<?php

use App\Http\Middleware\PastikanAdmin;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    // Otorisasi channel privat Reverb lewat POST /api/broadcasting/auth dengan token Sanctum
    ->withBroadcasting(
        __DIR__.'/../routes/channels.php',
        ['prefix' => 'api', 'middleware' => ['api', 'auth:sanctum']],
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Semua request datang lewat Nginx api-gateway & Cloudflare Tunnel
        $middleware->trustProxies(at: '*');
        $middleware->alias(['admin' => PastikanAdmin::class]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Error di /api/* selalu dikembalikan sebagai JSON
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // Format error seragam untuk API: frontend cukup membaca kunci "message".
        // 403 dan 409 sudah berbahasa Indonesia dari abort() di controller.
        $isApi = fn (Request $request) => $request->is('api/*') || $request->expectsJson();

        $exceptions->render(function (NotFoundHttpException $e, Request $request) use ($isApi) {
            if (! $isApi($request)) {
                return null;
            }

            // Pesan bawaan (model tidak ditemukan / route tidak ada) disembunyikan,
            // karena menyebut nama class internal. Pesan dari abort(404, '...') dipertahankan.
            $pesan = $e->getMessage();
            $bawaan = $e->getPrevious() instanceof ModelNotFoundException
                || $pesan === ''
                || str_starts_with($pesan, 'The route');

            return response()->json(['message' => $bawaan ? 'Data tidak ditemukan.' : $pesan], 404);
        });

        $exceptions->render(function (AuthenticationException $e, Request $request) use ($isApi) {
            if (! $isApi($request)) {
                return null;
            }

            return response()->json(['message' => 'Silakan masuk terlebih dahulu.'], 401);
        });

        $exceptions->render(function (ThrottleRequestsException $e, Request $request) use ($isApi) {
            if (! $isApi($request)) {
                return null;
            }

            $detik = (int) ($e->getHeaders()['Retry-After'] ?? 60);

            return response()->json(
                ['message' => "Terlalu banyak percobaan. Coba lagi dalam {$detik} detik."],
                429,
                $e->getHeaders(),
            );
        });

        // Error HTTP lain dari abort() (403, 409, ...): pesan dipertahankan, tetapi tanpa
        // trace/path file. Trace tetap muncul saat APP_DEBUG=true kalau tidak ditangani di sini,
        // dan docker-compose.yml memakai APP_DEBUG=true sebagai default.
        // Didaftarkan terakhir: 404 dan 429 sudah ditangani callback di atas.
        $exceptions->render(function (HttpExceptionInterface $e, Request $request) use ($isApi) {
            if (! $isApi($request)) {
                return null;
            }

            $kode = $e->getStatusCode();
            $pesan = match (true) {
                $kode === 405 => 'Metode tidak didukung untuk alamat ini.',
                $e->getMessage() !== '' => $e->getMessage(),
                default => 'Terjadi kesalahan.',
            };

            return response()->json(['message' => $pesan], $kode, $e->getHeaders());
        });
    })->create();
