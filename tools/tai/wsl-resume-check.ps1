# Read-only checkpoint for the VMP activation recorded before restart.
$ErrorActionPreference = 'Stop'
$activationCheckpoint = [DateTimeOffset]::Parse('2026-11-27T18:12:58+07:00')
$os = Get-CimInstance Win32_OperatingSystem
$boot = [DateTimeOffset]$os.LastBootUpTime
$feature = Get-CimInstance Win32_OptionalFeature -Filter "Name='VirtualMachinePlatform'"
$pending = Test-Path 'HKLM:/SOFTWARE/Microsoft/Windows/CurrentVersion/Component Based Servicing/RebootPending'
$ready = $feature.InstallState -eq 1 -and $boot -gt $activationCheckpoint -and !$pending
[pscustomobject]@{
    Computer = $env:COMPUTERNAME
    LastBoot = $boot.ToString('o')
    PreviousCheckpoint = $activationCheckpoint.ToString('o')
    VirtualMachinePlatform = $feature.InstallState
    ComponentServicingRestartPending = $pending
    ReadyForWslInstall = $ready
}
if (!$ready) { exit 2 }
