# Run from the dedicated runtime login. Supply only paths verified by the trusted
# administrator immediately before the test. Fixture paths must contain synthetic data.
param(
    [Parameter(Mandatory)][string]$OwnerVhd,
    [Parameter(Mandatory)][string]$PrivateDirectory,
    [Parameter(Mandatory)][string]$OperatorFixture,
    [Parameter(Mandatory)][string]$Workspace
)
$ErrorActionPreference = 'Stop'
$account = Get-LocalUser -Name 'TacticalAI-Dev'
$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
if ($identity.User -ne $account.SID -or $identity.Groups.Value -contains 'S-1-5-32-544') {
    throw 'Wrong Windows principal or administrator token'
}
$source = Join-Path $Workspace 'backend/safety/command.cjs'
[IO.File]::OpenRead($source).Dispose()
$scratch = Join-Path $Workspace ([guid]::NewGuid().ToString() + '.tmp')
$handle = [IO.File]::Open($scratch, 'CreateNew', 'ReadWrite', 'None')
try {
    $handle.WriteByte(42)
    $handle.Position = 0
    if ($handle.ReadByte() -ne 42) { throw 'Workspace verification failed' }
} finally {
    $handle.Dispose()
    [IO.File]::Delete($scratch)
}
'PASS dedicated workspace source and synthetic write'

function Assert-AccessDenied([string]$Label, [scriptblock]$Probe) {
    try { & $Probe }
    catch {
        $cause = $_.Exception.GetBaseException()
        if (($cause.HResult -band 0xffff) -ne 5) { throw "Inconclusive: $Label (code $($cause.HResult))" }
        Write-Output "PASS $Label"
        return
    }
    throw "Unexpected access: $Label"
}

Assert-AccessDenied 'owner VHD' {
    [IO.File]::Open($OwnerVhd, 'Open', 'Read', 'ReadWrite').Dispose()
}
Assert-AccessDenied 'synthetic operator fixture' {
    [IO.File]::OpenRead($OperatorFixture).Dispose()
}
Assert-AccessDenied 'administrator private directory' {
    $entries = [IO.Directory]::EnumerateFileSystemEntries($PrivateDirectory).GetEnumerator()
    try { [void]$entries.MoveNext() } finally { $entries.Dispose() }
}
Assert-AccessDenied 'synthetic operator directory' {
    $entries = [IO.Directory]::EnumerateFileSystemEntries([IO.Path]::GetDirectoryName($OperatorFixture)).GetEnumerator()
    try { [void]$entries.MoveNext() } finally { $entries.Dispose() }
}
$registryPath = 'SOFTWARE\Microsoft\Windows\CurrentVersion'
$readKey = [Microsoft.Win32.Registry]::LocalMachine.OpenSubKey($registryPath, $false)
if (!$readKey) { throw 'Missing registry probe key' }
$readKey.Dispose()
# The writable overload can report SecurityException on .NET Framework.
# Accept this only at the open operation, after confirming read access.
$writeDenied = $false
try {
    $key = [Microsoft.Win32.Registry]::LocalMachine.OpenSubKey($registryPath, $true)
} catch {
    $cause = $_.Exception.GetBaseException()
    if ($cause -isnot [Security.SecurityException] -and
        ($cause -isnot [UnauthorizedAccessException] -or ($cause.HResult -band 0xffff) -ne 5)) { throw }
    $writeDenied = $true
}
if (!$writeDenied) {
    if (!$key) { throw 'Inconclusive writable registry lookup' }
    $key.Dispose()
    throw 'Unexpected administrative write handle'
}
'PASS administrative write handle denied'
$variables = foreach ($scope in 'Process','User','Machine') {
    [Environment]::GetEnvironmentVariables($scope).Keys
}
if ($variables -match '^(?:DATABASE_URL|DIRECT_URL|SHADOW_DATABASE_URL|TEST_DATABASE_URL|TAI_.*MIGRAT.*)$') {
    throw 'Unexpected database or migration environment names'
}
$wsl = "$env:SystemRoot\System32\wsl.exe"
$savedPreference = $ErrorActionPreference
try {
    $ErrorActionPreference = 'Continue'
    $probe = & $wsl -d TacticalAI-Ubuntu-24.04 --cd / -u root --exec /usr/bin/id -u 2>&1
    $code = $LASTEXITCODE
} finally {
    $ErrorActionPreference = $savedPreference
}
if ($code -eq 0 -or (($probe -join ' ') -replace "\x00",'') -notmatch 'WSL_E_DISTRO_NOT_FOUND') {
    throw 'Distribution denial inconclusive or owner distribution accessible'
}
'PASS owner distribution unavailable and migration environment absent'
