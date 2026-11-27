# Read-only checkpoint for the VMP activation recorded before restart.
$ErrorActionPreference = 'Stop'
$activationCheckpoint = [DateTimeOffset]::Parse('2026-11-27T18:12:58+07:00')
$os = Get-CimInstance Win32_OperatingSystem
$boot = [DateTimeOffset]$os.LastBootUpTime
$feature = Get-CimInstance Win32_OptionalFeature -Filter "Name='VirtualMachinePlatform'"
$pending = Test-Path 'HKLM:/SOFTWARE/Microsoft/Windows/CurrentVersion/Component Based Servicing/RebootPending'
# These records explain a pending gate. Missing or rotated logs do not prove a reboot.
$kernelBoot = Get-WinEvent -FilterHashtable @{
    LogName = 'System'; ProviderName = 'Microsoft-Windows-Kernel-General'; Id = 12
} -MaxEvents 1 -ErrorAction SilentlyContinue
$vmpRestart = Get-WinEvent -FilterHashtable @{
    LogName = 'Setup'; ProviderName = 'Microsoft-Windows-Servicing'; Id = 13
} -ErrorAction SilentlyContinue | Where-Object {
    $_.ToXml().Contains('VirtualMachinePlatform')
} | Select-Object -First 1
$ready = $feature.InstallState -eq 1 -and $boot -gt $activationCheckpoint -and !$pending
[pscustomobject]@{
    Computer = $env:COMPUTERNAME
    LastBoot = $boot.ToString('o')
    KernelBootEvent12 = $kernelBoot.TimeCreated
    LastVmpRestartEvent13 = $vmpRestart.TimeCreated
    PreviousCheckpoint = $activationCheckpoint.ToString('o')
    VirtualMachinePlatform = $feature.InstallState
    ComponentServicingRestartPending = $pending
    ReadyForWslInstall = $ready
}
if (!$ready) { exit 2 }
