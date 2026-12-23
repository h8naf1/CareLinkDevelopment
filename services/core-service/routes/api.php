<?php

use App\Http\Controllers\Api\Admin\KategoriDaruratController as AdminKategoriDaruratController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\KategoriDaruratController;
use App\Http\Controllers\Api\KontakDaruratController;
use App\Http\Controllers\Api\PermintaanBantuanController;
use App\Http\Controllers\Api\ProfilKesehatanController;
use App\Http\Controllers\Api\ResponPenolongController;
use App\Http\Controllers\HealthController;
use Illuminate\Support\Facades\Route;

// Semua route di file ini otomatis diawali /api (contoh: /api/health)

Route::get('/health', HealthController::class);

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

Route::get('/kategori-darurat', [KategoriDaruratController::class, 'index']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::patch('/me/pengaturan', [AuthController::class, 'pengaturan']);

    Route::get('/profil-kesehatan', [ProfilKesehatanController::class, 'show']);
    Route::put('/profil-kesehatan', [ProfilKesehatanController::class, 'update']);
    Route::apiResource('kontak-darurat', KontakDaruratController::class)->except('show');
    // SOS. /permintaan/sekitar, /aktif, dan /riwayat ditulis sebelum /permintaan/{id}, dan {id} dibatasi angka.
    Route::post('/permintaan', [PermintaanBantuanController::class, 'store'])->middleware('throttle:sos');
    Route::get('/permintaan/sekitar', [PermintaanBantuanController::class, 'sekitar']);
    Route::get('/permintaan/aktif', [PermintaanBantuanController::class, 'aktif']);
    Route::get('/permintaan/riwayat', [PermintaanBantuanController::class, 'riwayat']);
    Route::get('/permintaan/{id}', [PermintaanBantuanController::class, 'show'])->whereNumber('id');
    Route::post('/permintaan/{id}/batal', [PermintaanBantuanController::class, 'batal'])->whereNumber('id');
    Route::post('/permintaan/{id}/selesai', [PermintaanBantuanController::class, 'selesai'])->whereNumber('id');
    Route::post('/permintaan/{id}/respon', [ResponPenolongController::class, 'store'])->whereNumber('id')->middleware('throttle:penolong');
    Route::get('/permintaan/{id}/profil-korban', [PermintaanBantuanController::class, 'profilKorban'])->whereNumber('id');
    // Panel admin: setiap rute di dalam grup ini otomatis dijaga middleware "admin".
    Route::patch('/respon/{id}', [ResponPenolongController::class, 'update'])->whereNumber('id')->middleware('throttle:penolong');
    Route::middleware('admin')->prefix('admin')->group(function () {
        Route::get('/kategori-darurat', [AdminKategoriDaruratController::class, 'index']);
        Route::post('/kategori-darurat', [AdminKategoriDaruratController::class, 'store']);
        Route::patch('/kategori-darurat/{id}', [AdminKategoriDaruratController::class, 'update'])->whereNumber('id');
    });
});
