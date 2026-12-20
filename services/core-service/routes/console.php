<?php

use App\Events\StatusPermintaanBerubah;
use App\Models\PermintaanBantuan;
use App\Support\Siaran;
use Illuminate\Filesystem\AwsS3V3Adapter;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schedule;
use Illuminate\Support\Facades\Storage;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

/*
| Membuat bucket MinIO (AWS_BUCKET) bila belum ada.
| Dipanggil otomatis oleh docker-entrypoint.sh saat kontainer core-service start.
| Tidak pernah menggagalkan start-up: kalau MinIO mati, cukup tampil peringatan.
*/
Artisan::command('carelink:siapkan-bucket', function () {
    $bucket = (string) config('filesystems.disks.s3.bucket');

    try {
        $disk = Storage::disk('s3');
        if (! $disk instanceof AwsS3V3Adapter) {
            $this->warn('Disk s3 bukan driver S3, bucket dilewati.');

            return;
        }
        $client = $disk->getClient();

        if ($client->doesBucketExist($bucket)) {
            $this->info("Bucket [{$bucket}] sudah ada.");

            return;
        }

        $client->createBucket(['Bucket' => $bucket]);
        $this->info("Bucket [{$bucket}] berhasil dibuat.");
    } catch (Throwable $e) {
        $this->warn("MinIO belum bisa dihubungi, bucket [{$bucket}] dilewati: ".$e->getMessage());
    }
})->purpose('Membuat bucket MinIO CareLink bila belum ada');

/*
| Menutup SOS yang terlupa: masih aktif lebih dari 2 jam sejak dibuat.
| Status menjadi "dibatalkan" (enum tidak punya "kedaluwarsa"), semua respon
| penolong ikut "selesai", lalu disiarkan supaya pin hilang dari peta penolong.
*/
Artisan::command('carelink:tutup-sos-basi', function () {
    $batas = now()->subHours(2);

    $daftar = PermintaanBantuan::whereIn('status', PermintaanBantuan::STATUS_AKTIF)
        ->where('waktu_mulai', '<', $batas)
        ->get();

    $jumlah = 0;

    foreach ($daftar as $permintaan) {
        $ditutup = DB::transaction(function () use ($permintaan) {
            // Cek ulang statusnya: bisa saja korban atau penolong baru saja menekan "selesai".
            $berubah = PermintaanBantuan::whereKey($permintaan->id)
                ->whereIn('status', PermintaanBantuan::STATUS_AKTIF)
                ->update(['status' => 'dibatalkan', 'waktu_selesai' => now()]);

            if ($berubah === 0) {
                return false;
            }

            $permintaan->respon()->update(['status_respon' => 'selesai']);

            return true;
        });

        if ($ditutup) {
            Siaran::kirim(new StatusPermintaanBerubah($permintaan->refresh()));
            $jumlah++;
        }
    }

    $this->info("{$jumlah} SOS basi ditutup.");
})->purpose('Menutup SOS yang masih aktif lebih dari 2 jam');

// petugas jadwal untuk menjalankan perintah tanpa event setiap 15 mnt
Schedule::command('carelink:tutup-sos-basi')->everyFifteenMinutes();
