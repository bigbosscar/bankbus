# Bank Bus - open psql with UTF-8 output (Windows).
#
# Why this exists: the Windows console defaults to code page 437/1252, so
# selecting Mongolian text either fails with
#   ERROR: character with byte sequence ... has no equivalent in encoding "WIN1252"
# or renders as mojibake. This launcher switches the console to UTF-8 and forces
# psql's client encoding before starting it.
#
# Usage:
#   powershell -ExecutionPolicy Bypass -File scripts\psql.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\psql.ps1 -c "SELECT 1;"
#
# NOTE: this file is intentionally ASCII-only. Windows PowerShell 5.1 reads .ps1
# files using the ANSI code page unless they start with a UTF-8 BOM, so non-ASCII
# string literals would break parsing on another machine.

$ErrorActionPreference = "Stop"

# 1) Console code page -> UTF-8. Must happen BEFORE psql starts.
chcp 65001 > $null

# 2) PowerShell 5.1 caches the console encoding when it starts, so `chcp` alone
#    is not enough: PowerShell would still decode the child process output as
#    the original code page and print mojibake. Assigning [Console]::OutputEncoding
#    updates both the console code page and PowerShell's own decoder.
try {
    [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
    [Console]::InputEncoding = New-Object System.Text.UTF8Encoding $false
    $OutputEncoding = New-Object System.Text.UTF8Encoding $false
} catch {
    # Some hosts do not allow changing the console encoding; chcp above is the fallback.
}

# 3) Force the client encoding as well (belt and braces).
$env:PGCLIENTENCODING = "UTF8"

$url = if ($env:DATABASE_URL) {
    $env:DATABASE_URL
} else {
    "postgres://bankbus:bankbus_dev_pw@127.0.0.1:5433/bank_bus"
}

$env:PGPASSWORD = "bankbus_dev_pw"

# 3) Locate psql.exe: PATH -> PG_BIN -> PSQL_PATH -> common install folders.
$candidates = New-Object System.Collections.Generic.List[string]

$onPath = Get-Command psql -ErrorAction SilentlyContinue
if ($onPath) { $candidates.Add($onPath.Source) }

if ($env:PG_BIN)    { $candidates.Add((Join-Path $env:PG_BIN "psql.exe")) }
if ($env:PSQL_PATH) { $candidates.Add($env:PSQL_PATH) }

foreach ($root in @(
        "D:\Program Files 2\PostgreSQL",
        "C:\Program Files\PostgreSQL",
        "C:\Program Files (x86)\PostgreSQL",
        "D:\PostgreSQL")) {
    if (Test-Path $root) {
        $candidates.Add((Join-Path $root "bin\psql.exe"))
        Get-ChildItem $root -Directory -ErrorAction SilentlyContinue |
            Sort-Object Name -Descending |
            ForEach-Object { $candidates.Add((Join-Path $_.FullName "bin\psql.exe")) }
    }
}

$psql = $candidates | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1

if (-not $psql) {
    throw "psql.exe not found. Set PG_BIN to your PostgreSQL bin folder, e.g. `$env:PG_BIN = 'C:\Program Files\PostgreSQL\16\bin'"
}

Write-Host "psql : $psql"
Write-Host "code : UTF-8 (chcp 65001)" -ForegroundColor DarkGray
Write-Host "exit : \q" -ForegroundColor DarkGray
Write-Host ""

& $psql $url @args
exit $LASTEXITCODE
