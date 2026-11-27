# Run under the intended distribution owner's Windows identity after distro setup.
# Metadata only. Never opens a profile, VHD, socket or database.
param([Parameter(Mandatory)][System.Security.Principal.SecurityIdentifier]$RuntimeWindowsSid)
$ErrorActionPreference = 'Stop'
$owner = [Security.Principal.WindowsIdentity]::GetCurrent().User
if ($owner.Equals($RuntimeWindowsSid)) { throw 'E_WSL_SHARED_WINDOWS_PRINCIPAL' }
$root = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Lxss'
$distro = @(Get-ChildItem -LiteralPath $root | Get-ItemProperty | Where-Object DistributionName -ceq 'TacticalAI-Ubuntu-24.04')
if ($distro.Count -ne 1 -or $distro[0].Version -ne 2) { throw 'E_WSL_REGISTRATION' }
$uid = & "$env:SystemRoot\System32\wsl.exe" --distribution TacticalAI-Ubuntu-24.04 --user root --exec /usr/bin/id -u
if ($LASTEXITCODE -ne 0 -or ($uid -join '').Trim() -ne '0') { throw 'E_WSL_OWNER_PROBE' }
'Owner can select guest root. Distinct runtime SID still requires an independent negative access test.'
