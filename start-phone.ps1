Set-Location $PSScriptRoot
$env:DEMO_LAN_IP = (Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq "Up" } | Select-Object -First 1).IPv4Address.IPAddress
if (!$env:DEMO_LAN_IP) { throw "Connect to Wi-Fi first." }
$env:WALLET_PORT = "5021"
Write-Host "Wallet http://127.0.0.1:5021/ | Phone viewer http://${env:DEMO_LAN_IP}:5020/"
& .\.venv\Scripts\python.exe -m backend.app
