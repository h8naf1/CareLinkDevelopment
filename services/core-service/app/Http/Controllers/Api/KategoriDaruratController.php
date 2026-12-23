<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\KategoriDarurat;
use Illuminate\Http\JsonResponse;

class KategoriDaruratController extends Controller
{
    /** Publik: hanya kategori aktif. Dipakai halaman tombol SOS sebelum maupun sesudah login. */
    public function index(): JsonResponse
    {
        return response()->json(KategoriDarurat::where('aktif', true)->orderBy('id')->get());
    }
}
