$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$sdk=(Get-Command dotnet -ErrorAction SilentlyContinue).Source
if(!$sdk){$sdk=Join-Path $env:LOCALAPPDATA 'RbsVerifiedSdk/dotnet.exe'}
if(!(Test-Path $sdk)){throw 'Install the .NET 10 SDK to start the RBS demo.'}
& $sdk build (Join-Path $root 'apps/api/Rbs.Api.csproj') --nologo
if($LASTEXITCODE -ne 0){throw 'API build failed.'}
$app=Join-Path $root 'apps/api/bin/Debug/net10.0/Rbs.Api.dll'
$web=Join-Path $root 'apps/web'
Push-Location $web
try{
 if(!(Test-Path 'node_modules/next/package.json')){npm ci; if($LASTEXITCODE -ne 0){throw 'Dependency install failed.'}}
 $api=Start-Process $sdk -ArgumentList ('"'+$app+'"') -WindowStyle Hidden -PassThru
 $worker=Start-Process $sdk -ArgumentList ('"'+$app+'" --worker') -WindowStyle Hidden -PassThru
 & (Join-Path $PSScriptRoot 'web.ps1') dev
}finally{
 foreach($child in @($worker,$api)){if($child -and !$child.HasExited){$child.Kill()}}
 Pop-Location
}
