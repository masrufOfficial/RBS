param([ValidateSet('dev','build','start','lint','check')][string]$Task='dev')
$ErrorActionPreference='Stop'
$web=(Resolve-Path (Join-Path $PSScriptRoot '../../apps/web')).Path
$modules=Get-Item (Join-Path $web 'node_modules') -ErrorAction SilentlyContinue
if($modules -and $modules.LinkType -eq 'Junction'){
    # Webpack on Windows resolves cross-volume junctions as absolute module requests.
    $run=Split-Path $modules.Target[0] -Parent
    foreach($name in @('package.json','package-lock.json','next.config.mjs','eslint.config.mjs','tsconfig.json')){
        Copy-Item -LiteralPath (Join-Path $web $name) -Destination $run -Force
    }
    Copy-Item -LiteralPath (Join-Path $web 'app') -Destination $run -Recurse -Force
}else{$run=$web}
Push-Location $run
try{
    if(!(Test-Path 'node_modules/next/package.json')){npm ci;if($LASTEXITCODE -ne 0){throw 'Dependency install failed.'}}
    $env:NEXT_TELEMETRY_DISABLED='1'
    npm run $Task
    if($LASTEXITCODE -ne 0){throw "Frontend $Task failed."}
}finally{Pop-Location}

