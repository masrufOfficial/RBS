# Starts the demo, opens it in Chrome, and stops it once the last RBS tab is closed.
# An open tab holds the Next.js dev websocket, so "no client on port 3000" means "no tab".
param([switch]$NoBrowser,[int]$CloseGraceSeconds=10)
$ErrorActionPreference='Stop'
$url='http://127.0.0.1:3000'

function Open-Workspace{
    if($NoBrowser){return}
    $chrome=@($env:ProgramFiles,${env:ProgramFiles(x86)},$env:LOCALAPPDATA) | Where-Object {$_} |
        ForEach-Object {Join-Path $_ 'Google\Chrome\Application\chrome.exe'} |
        Where-Object {Test-Path $_} | Select-Object -First 1
    if($chrome){Start-Process $chrome -ArgumentList $url}else{Start-Process $url}
}
function Test-Url([string]$Address){
    try{$null=Invoke-WebRequest $Address -UseBasicParsing -TimeoutSec 60;return $true}catch{return $false}
}
function Test-Listening([int]$Port){
    [bool](Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue)
}
function Test-TabOpen{
    [bool](Get-NetTCPConnection -State Established -RemotePort 3000 -ErrorAction SilentlyContinue |
        Where-Object {$_.RemoteAddress -eq '127.0.0.1' -and $_.OwningProcess -ne $PID})
}

if((Test-Listening 3000) -or (Test-Listening 5138)){
    if((Test-Url 'http://127.0.0.1:5138/health') -and (Test-Url $url)){
        Write-Host 'RBS is already running. Opening another tab.'
        Open-Workspace
        exit 0
    }
    Write-Host 'Port 3000 or 5138 is in use by another program. Close it and try again.' -ForegroundColor Red
    exit 1
}

# Windows ends every process in this job when the launcher exits, even if its window is closed.
Add-Type -TypeDefinition @'
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;
public static class RbsJob {
    [StructLayout(LayoutKind.Sequential)] struct Basic { public long ProcessTime, JobTime; public uint Flags; public UIntPtr MinSet, MaxSet; public uint ActiveLimit; public UIntPtr Affinity; public uint Priority, Scheduling; }
    [StructLayout(LayoutKind.Sequential)] struct Io { public ulong A, B, C, D, E, F; }
    [StructLayout(LayoutKind.Sequential)] struct Extended { public Basic Basic; public Io Io; public UIntPtr ProcessMemory, JobMemory, PeakProcess, PeakJob; }
    [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)] static extern IntPtr CreateJobObject(IntPtr security, string name);
    [DllImport("kernel32.dll", SetLastError = true)] static extern bool SetInformationJobObject(IntPtr job, int kind, ref Extended info, int size);
    [DllImport("kernel32.dll", SetLastError = true)] static extern bool AssignProcessToJobObject(IntPtr job, IntPtr process);
    [DllImport("kernel32.dll", SetLastError = true)] static extern bool TerminateJobObject(IntPtr job, uint code);
    public static IntPtr Create() {
        var job = CreateJobObject(IntPtr.Zero, null);
        var info = new Extended(); info.Basic.Flags = 0x2000; // JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
        if (job == IntPtr.Zero || !SetInformationJobObject(job, 9, ref info, Marshal.SizeOf(typeof(Extended)))) throw new Win32Exception();
        return job;
    }
    public static void Add(IntPtr job, IntPtr process) { if (!AssignProcessToJobObject(job, process)) throw new Win32Exception(); }
    public static void Stop(IntPtr job) { TerminateJobObject(job, 0); }
}
'@

$job=[RbsJob]::Create()
try{
    Write-Host 'Starting RBS. Chrome opens when it is ready.'
    $script=Join-Path $PSScriptRoot 'start-demo.ps1'
    $demo=Start-Process powershell.exe -NoNewWindow -PassThru -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$script`""
    [RbsJob]::Add($job,$demo.Handle)

    while(!((Test-Listening 3000) -and (Test-Listening 5138))){
        if($demo.HasExited){throw 'RBS did not start. See the messages above.'}
        Start-Sleep -Seconds 1
    }
    if(!(Test-Url 'http://127.0.0.1:5138/health') -or !(Test-Url $url)){throw 'RBS started but is not responding.'}

    Open-Workspace
    Write-Host "RBS is running at $url. Close its Chrome tab to stop it." -ForegroundColor Green

    $seen=$false;$closedAt=$null
    while($true){
        if($demo.HasExited){throw 'RBS stopped unexpectedly. See the messages above.'}
        if(Test-TabOpen){$seen=$true;$closedAt=$null}
        elseif($seen){
            # The grace period lets a page refresh reconnect.
            if(!$closedAt){$closedAt=Get-Date}
            elseif(((Get-Date)-$closedAt).TotalSeconds -ge $CloseGraceSeconds){break}
        }
        Start-Sleep -Seconds 1
    }
    Write-Host 'RBS tab closed. Stopping localhost.'
}catch{
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}finally{
    [RbsJob]::Stop($job)
}
exit 0
