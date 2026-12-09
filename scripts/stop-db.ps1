# Банк Бус — локал Postgres зогсоох (Windows wrapper)
# Бодит ажил нь scripts/db.mjs дотор байна.
#
# Ашиглах:
#   npm run db:stop
#   powershell -ExecutionPolicy Bypass -File scripts\stop-db.ps1

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot

$code = 1
Push-Location $root
try {
    & node scripts\db.mjs stop @args
    $code = $LASTEXITCODE
}
finally {
    Pop-Location
}

exit $code
