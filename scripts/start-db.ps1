# Банк Бус — локал Postgres эхлүүлэх (Windows wrapper)
#
# Бодит ажил нь scripts/db.mjs дотор байгаа тул Windows, macOS, Linux дээр
# ижил ажиллана. Энэ файл зөвхөн Windows-ийн нэг онцлолтыг шийднэ:
# HKCU\Software\Microsoft\Command Processor\AutoRun тохиргоо нь postgres-ийн
# `cmd /c postgres -V` дуудлагын stdout-д мөр нэмж, эхлэхэд
# "could not locate matching postgres executable" алдаа үүсгэдэг.
# Скрипт нь AutoRun-ийг түр унтраагаад, дууссаны дараа хуучин утгаар нь тавина.
#
# Ашиглах:
#   npm run db:start
#   powershell -ExecutionPolicy Bypass -File scripts\start-db.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\start-db.ps1 --port 5434

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$key = "HKCU:\Software\Microsoft\Command Processor"
$autoRun = (Get-ItemProperty -Path $key -Name AutoRun -ErrorAction SilentlyContinue).AutoRun

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw "node олдсонгүй — Node.js суулгасан эсэхээ шалгана уу."
}

$code = 1
Push-Location $root
try {
    if ($autoRun) {
        Remove-ItemProperty -Path $key -Name AutoRun -Force
    }
    & node scripts\db.mjs start @args
    $code = $LASTEXITCODE
}
finally {
    if ($autoRun) {
        Set-ItemProperty -Path $key -Name AutoRun -Value $autoRun
    }
    Pop-Location
}

exit $code
