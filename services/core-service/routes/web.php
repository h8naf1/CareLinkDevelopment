<?php

use Illuminate\Support\Facades\Route;

// core-service adalah REST API murni. Halaman web disajikan oleh frontend/ (React) lewat Nginx.
Route::get('/', fn () => response()->json([
    'service' => 'core-service',
    'message' => 'CareLink core-service API. Lihat /api/health.',
]));
