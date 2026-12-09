# Банк Бус — бүгдийг зогсоох (Windows wrapper)
# Next.js web (3000), Express API (4000), локал Postgres.
# Бодит ажил нь scripts/db.mjs дотор байна.
#
# Ашиглах:
#   npm run stop
#   powershell -ExecutionPolicy Bypass -File scripts\stop-all.ps1

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot

$code = 1
Push-Location $root
try {
    & node scripts\db.mjs stop-all @args
    $code = $LASTEXITCODE
}
finally {
    Pop-Location
}

exit $code
