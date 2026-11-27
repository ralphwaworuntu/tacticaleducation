# Local preflight, before starting Node. Registry access only enumerates names.
[CmdletBinding()]
param(
    [ValidateSet('local-unit','local-test','local-dev','local-stg')]
    [string]$ProfileName = 'local-unit',
    [switch]$RunUnit
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
if ($root -ne 'C:\Users\user\Documents\tactical-ai-office-dev') { throw 'E_WORKTREE' }
if ((git -C $root branch --show-current) -ne 'feature/tai-safety-guard') { throw 'E_WORKTREE_BRANCH' }
$deny = '^(DATABASE_URL|TEST_DATABASE_URL|NODE_OPTIONS|NODE_PATH|PRISMA_.*|DOTENV_.*|SMTP_.*|OPENAI_.*|.*_PROXY|DEV_PROXY_TARGET|API_URL|VITE_.*|JWT_.*|PORT|FRONTEND_URL|APP_URL|TAI_WORKTREE_ID|ACCESS_TOKEN_TTL_MINUTES|REFRESH_TOKEN_TTL_DAYS)$'
. (Join-Path $PSScriptRoot 'persistent-env.ps1')
foreach ($keyPath in @('HKCU:\Environment','HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager\Environment')) {
    if (Test-Path -LiteralPath $keyPath) {
        $names = (Get-Item -LiteralPath $keyPath).GetValueNames()
        Assert-TaiPersistentNames -Names $names -DeniedPattern $deny
    }
}
# Enumerate effective names without logging values.
if (([Environment]::GetEnvironmentVariables().Keys | Where-Object { $_ -match $deny })) { throw 'E_OS_OVERRIDE' }
foreach ($dir in @($root, "$root\backend", "$root\backend\prisma", "$root\frontend")) {
    if (Get-ChildItem -LiteralPath $dir -Force -Name | Where-Object { $_ -match '^\.env($|\.)' -and $_ -cne '.env.example' }) { throw 'E_REPO_ENV' }
}
if ($RunUnit) {
    if ($ProfileName -ne 'local-unit') { throw 'E_CMD_PROFILE' }
    $exe = (Get-Command node.exe -CommandType Application).Source
    Push-Location -LiteralPath "$root\backend"
    try {
        & $exe safety/command.cjs unit
        if ($LASTEXITCODE -ne 0) { throw 'E_UNIT_RUN' }
    } finally { Pop-Location }
}
Write-Output 'Local preflight PASS'
