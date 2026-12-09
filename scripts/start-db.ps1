# Банк Бус — тусдаа локал Postgres (порт 5433) эхлүүлэх
#
# Анхаар: энэ орчинд HKCU\Software\Microsoft\Command Processor\AutoRun
# тохиргоо нь cmd.exe-ээр дамжуулсан процессын stdout-д мөр нэмдэг.
# postgres нь ажиллаж эхлэхдээ `cmd /c postgres -V` ажиллуулдаг тул
# AutoRun түр унтраахгүй бол "could not locate matching postgres executable"
# гэсэн алдаа гардаг. Скрипт нь AutoRun-ийг түр унтраагаад, эхэлсний дараа
# яг хуучин утгаар нь буцааж тавина.

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$dataDir = Join-Path $root ".pgdata"
$pgBin = "C:\Program Files\PostgreSQL\18\bin"
$port = 5433

if (-not (Test-Path $dataDir)) {
    throw "Мэдээллийн сангийн фолдер олдсонгүй: $dataDir (эхлээд initdb хийнэ үү)"
}

$inUse = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
if ($inUse) {
    Write-Host "Postgres аль хэдийн $port порт дээр ажиллаж байна (PID $($inUse[0].OwningProcess))."
    exit 0
}

$key = "HKCU:\Software\Microsoft\Command Processor"
$autoRun = (Get-ItemProperty -Path $key -Name AutoRun -ErrorAction SilentlyContinue).AutoRun

try {
    if ($autoRun) {
        Remove-ItemProperty -Path $key -Name AutoRun -Force
    }

    $process = Start-Process -FilePath (Join-Path $pgBin "postgres.exe") `
        -ArgumentList "-D", ".pgdata", "-p", "$port" `
        -WorkingDirectory $root `
        -WindowStyle Hidden `
        -RedirectStandardError (Join-Path $dataDir "server.err") `
        -RedirectStandardOutput (Join-Path $dataDir "server.out") `
        -PassThru

    for ($i = 0; $i -lt 30; $i++) {
        Start-Sleep -Milliseconds 500
        if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {
            Write-Host "Postgres ажиллаж эхэллээ: postgres://bankbus@127.0.0.1:$port/bank_bus (PID $($process.Id))"
            exit 0
        }
        if ($process.HasExited) { break }
    }
    throw "Postgres эхлэхэд алдаа гарлаа. Лог: $(Join-Path $dataDir 'server.err')"
}
finally {
    if ($autoRun) {
        Set-ItemProperty -Path $key -Name AutoRun -Value $autoRun
    }
}
