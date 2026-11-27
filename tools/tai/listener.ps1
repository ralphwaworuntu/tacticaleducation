$ErrorActionPreference = 'Stop'
$service = Get-CimInstance Win32_Service -Filter "Name='TacticalAI-MySQL8046'"
if ($service.State -ne 'Running' -or $service.ProcessId -le 0) { throw 'E_LISTENER_OWNER' }
if ($service.StartMode -ne 'Manual' -or $service.StartName -ne 'NT SERVICE\TacticalAI-MySQL8046') {throw 'E_SERVICE_IDENTITY'}
$process = Get-Process -Id $service.ProcessId
$endpoints = @(Get-NetTCPConnection -State Listen -OwningProcess $service.ProcessId)
if ($endpoints.Count -ne 1 -or $endpoints[0].LocalAddress -ne '127.0.0.1' -or $endpoints[0].LocalPort -ne 3316) {throw 'E_LISTENER_OWNER'}
$rows = @(Get-NetTCPConnection -State Listen -LocalPort 3316 | ForEach-Object {
    @{pid=$_.OwningProcess;address=$_.LocalAddress;port=$_.LocalPort;image=$process.ProcessName+'.exe'}
})
# Fail closed on any configured portproxy listener for the reserved port.
$forwarding = @(netsh interface portproxy show all)
if ($LASTEXITCODE) { throw 'E_LISTENER_OWNER' }
[ordered]@{service=$service.Name;servicePid=$service.ProcessId;executable=$process.Path;owners=$rows;forwarded=[bool]($forwarding -match '^\s*\S+\s+3316\s+')} | ConvertTo-Json -Depth 4 -Compress
