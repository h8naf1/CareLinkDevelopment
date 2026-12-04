<?php

namespace App\Http\Controllers;

use Illuminate\Filesystem\AwsS3V3Adapter;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Throwable;

/**
 * GET /api/health
 *
 * Mengecek kondisi core-service beserta dependensinya (db-core & MinIO).
 * Selalu membalas HTTP 200 selama Laravel hidup, supaya service tetap "sehat"
 * walau db-core / minio mati (fault isolation, skenario docker stop SJK).
 * Kondisi tiap dependensi dilaporkan di field "checks".
 */
class HealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $checks = [
            'database' => $this->checkDatabase(),
            'storage' => $this->checkStorage(),
        ];

        $semuaOk = collect($checks)->every(fn (array $c) => $c['status'] === 'ok');

        return response()->json([
            'service' => 'core-service',
            'status' => $semuaOk ? 'ok' : 'degraded',
            'checks' => $checks,
            'time' => now()->toIso8601String(),
        ]);
    }

    /** @return array{status: string, message?: string} */
    private function checkDatabase(): array
    {
        try {
            DB::connection()->getPdo();

            return ['status' => 'ok'];
        } catch (Throwable $e) {
            return ['status' => 'down', 'message' => 'db-core tidak bisa dihubungi'];
        }
    }

    /** @return array{status: string, message?: string} */
    private function checkStorage(): array
    {
        try {
            // doesBucketExist() mengembalikan false (bukan error) bila MinIO mati / bucket belum ada
            /** @var AwsS3V3Adapter $disk */
            $disk = Storage::disk('s3');
            $ok = $disk->getClient()->doesBucketExist((string) config('filesystems.disks.s3.bucket'));

            return $ok
                ? ['status' => 'ok']
                : ['status' => 'down', 'message' => 'MinIO tidak bisa dihubungi'];
        } catch (Throwable $e) {
            return ['status' => 'down', 'message' => 'MinIO tidak bisa dihubungi'];
        }
    }
}
