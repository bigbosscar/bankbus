# Stop everything: Next.js dev (3000), Express API (4000), local Postgres (5433)
$ErrorActionPreference = "Stop"

$ports = @(
    @{ Port = 3000; Name = "Next.js web" },
    @{ Port = 4000; Name = "Express API" },
    @{ Port = 5433; Name = "Postgres" }
)

foreach ($item in $ports) {
    $listeners = Get-NetTCPConnection -LocalPort $item.Port -State Listen -ErrorAction SilentlyContinue
    if (-not $listeners) {
        Write-Host "[skip] $($item.Name) (port $($item.Port)) is not running."
        continue
    }

    $processIds = $listeners | Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($processId in $processIds) {
        try {
            Stop-Process -Id $processId -Force
            Write-Host "[stop] $($item.Name) (port $($item.Port), PID $processId)"
        }
        catch {
            Write-Host "[warn] Could not stop PID $processId for $($item.Name): $($_.Exception.Message)"
        }
    }
}

Start-Sleep -Seconds 1

foreach ($item in $ports) {
    if (Get-NetTCPConnection -LocalPort $item.Port -State Listen -ErrorAction SilentlyContinue) {
        Write-Host "[warn] Port $($item.Port) is still listening."
    }
    else {
        Write-Host "[ok] Port $($item.Port) is free."
    }
}

Write-Host ""
Write-Host "Restart with:"
Write-Host "  powershell -ExecutionPolicy Bypass -File scripts\start-db.ps1"
Write-Host "  npm --prefix server run dev"
Write-Host "  npm --prefix web run dev"
