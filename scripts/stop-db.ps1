# Банк Бус — локал Postgres (порт 5433)-ыг зогсоох
$ErrorActionPreference = "Stop"

$listener = Get-NetTCPConnection -LocalPort 5433 -State Listen -ErrorAction SilentlyContinue
if (-not $listener) {
    Write-Host "Postgres 5433 порт дээр ажиллахгүй байна."
    exit 0
}

$processId = $listener[0].OwningProcess
Stop-Process -Id $processId
Write-Host "Postgres зогслоо (PID $processId)."
