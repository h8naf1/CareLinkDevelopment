# =========================================================
# Uji 4 skenario "docker stop" SJK (fault isolation & persistence)
# Jalankan dari root repo setelah: docker compose up -d --build
#   powershell -ExecutionPolicy Bypass -File scripts\uji-sjk.ps1
# =========================================================
param([string]$Gateway = "http://localhost:8080")

$ErrorActionPreference = "Continue"
$hasil = @()

function Get-Url([string]$path) {
    try {
        $r = Invoke-WebRequest -Uri "$Gateway$path" -UseBasicParsing -TimeoutSec 15
        return @{ Kode = [int]$r.StatusCode; Isi = $r.Content }
    } catch {
        $kode = 0
        $isi = ""
        if ($_.Exception.Response) { $kode = [int]$_.Exception.Response.StatusCode }
        if ($_.ErrorDetails) { $isi = $_.ErrorDetails.Message }
        return @{ Kode = $kode; Isi = $isi }
    }
}

function Test-Cek([string]$skenario, [string]$nama, [bool]$lulus, [string]$detail) {
    $script:hasil += [pscustomobject]@{ Skenario = $skenario; Cek = $nama; Hasil = $(if ($lulus) { "LULUS" } else { "GAGAL" }); Detail = $detail }
}

function Get-Up([string]$c) {
    return ((docker inspect -f "{{.State.Running}}" $c) -eq "true")
}

$semua = "api-gateway","core-service","realtime-geo-service","ai-faskes-service","db-core","db-assistant","minio"

# ---------- Persiapan: data penanda untuk uji persistence ----------
Write-Host "Persiapan data uji persistence..." -ForegroundColor Cyan
docker exec core-service php artisan tinker --execute "DB::table('cache')->updateOrInsert(['key'=>'uji_sjk'],['value'=>'data-tetap-ada','expiration'=>2147483647]); Storage::disk('s3')->put('uji-sjk/penanda.txt','file-tetap-ada');" | Out-Null

# ---------- Skenario 1: docker stop core-service ----------
$s = "1. stop core-service"
docker stop core-service | Out-Null
$others = "api-gateway","db-core","minio","ai-faskes-service" | ForEach-Object { Get-Up $_ }
Test-Cek $s "Kontainer lain tetap Up" (-not ($others -contains $false)) "api-gateway, db-core, minio, ai-faskes-service"
$r = Get-Url "/panduan-119";            Test-Cek $s "Halaman Panduan 119 terbuka" ($r.Kode -eq 200) "HTTP $($r.Kode)"
$r = Get-Url "/api/health";             Test-Cek $s "API membalas 503 + nomor 119" ($r.Kode -eq 503 -and $r.Isi -match "119") "HTTP $($r.Kode)"
$r = Get-Url "/api/assistant/health";   Test-Cek $s "ai-faskes-service tetap jalan" ($r.Kode -eq 200) "HTTP $($r.Kode)"
docker start core-service | Out-Null; Start-Sleep -Seconds 8

# ---------- Skenario 2: docker stop db-core ----------
$s = "2. stop db-core"
docker stop db-core | Out-Null
$others = "api-gateway","core-service","minio","ai-faskes-service" | ForEach-Object { Get-Up $_ }
Test-Cek $s "Web server & service lain tetap Up" (-not ($others -contains $false)) "api-gateway, core-service, minio, ai-faskes-service"
$r = Get-Url "/panduan-119";            Test-Cek $s "Panduan P3K cadangan + 119 terbuka" ($r.Kode -eq 200) "HTTP $($r.Kode)"
$r = Get-Url "/api/health";             Test-Cek $s "core-service hidup, database 'down'" ($r.Kode -eq 200 -and $r.Isi -match '"database":\{"status":"down"') "HTTP $($r.Kode)"
docker start db-core | Out-Null; Start-Sleep -Seconds 15

# ---------- Skenario 3: docker stop minio ----------
$s = "3. stop minio"
docker stop minio | Out-Null
$r = Get-Url "/api/health"
Test-Cek $s "core-service & db-core normal, storage 'down'" ($r.Kode -eq 200 -and $r.Isi -match '"database":\{"status":"ok"' -and $r.Isi -match '"storage":\{"status":"down"') "HTTP $($r.Kode)"
$r = Get-Url "/storage/carelink/uji-sjk/penanda.txt"
Test-Cek $s "File gagal dimuat -> frontend pakai placeholder" ($r.Kode -ne 200) "HTTP $($r.Kode)"
$r = Get-Url "/api/assistant/health";   Test-Cek $s "ai-faskes-service tetap jalan" ($r.Kode -eq 200) "HTTP $($r.Kode)"

# ---------- Skenario 4: stop semua lalu docker start ----------
$s = "4. docker start ulang"
docker stop core-service db-core | Out-Null
docker start core-service db-core minio | Out-Null
Start-Sleep -Seconds 20
$r = Get-Url "/api/health"
Test-Cek $s "Semua tersambung ulang (status ok)" ($r.Kode -eq 200 -and $r.Isi -match '"status":"ok"') "$($r.Isi)"
$isi = docker exec core-service php artisan tinker --execute "echo DB::table('cache')->where('key','uji_sjk')->value('value');"
Test-Cek $s "Data MySQL tidak hilang" ("$isi" -match "data-tetap-ada") "$isi"
$isi = docker exec core-service php artisan tinker --execute "echo Storage::disk('s3')->get('uji-sjk/penanda.txt');"
Test-Cek $s "File MinIO tidak hilang" ("$isi" -match "file-tetap-ada") "$isi"

# ---------- Bersihkan data penanda ----------
docker exec core-service php artisan tinker --execute "DB::table('cache')->where('key','uji_sjk')->delete(); Storage::disk('s3')->delete('uji-sjk/penanda.txt');" | Out-Null

$hasil | Format-Table -AutoSize -Wrap
$gagal = @($hasil | Where-Object Hasil -eq "GAGAL").Count
if ($gagal -eq 0) { Write-Host "SEMUA SKENARIO LULUS" -ForegroundColor Green } else { Write-Host "$gagal cek GAGAL" -ForegroundColor Red; exit 1 }
