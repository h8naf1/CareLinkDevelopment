<?php

use Illuminate\Filesystem\AwsS3V3Adapter;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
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
