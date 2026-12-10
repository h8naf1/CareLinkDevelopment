<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProfilKesehatanController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $profil = $request->user()->profilKesehatan;

        // 404, bukan {}: frontend perlu membedakan "belum ada" dari "kosong",
        // lalu mengarahkan user ke halaman isi profil.
        abort_if($profil === null, 404, 'Profil kesehatan belum diisi.');

        return response()->json($profil);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'golongan_darah' => ['nullable', 'string', 'max:5'],
            'alergi' => ['nullable', 'string', 'max:2000'],
            'riwayat_penyakit' => ['nullable', 'string', 'max:2000'],
            'obat_rutin' => ['nullable', 'string', 'max:2000'],
            'catatan_medis' => ['nullable', 'string', 'max:2000'],
            'bagikan_golongan_darah' => ['sometimes', 'boolean'],
            'bagikan_alergi' => ['sometimes', 'boolean'],
            'bagikan_riwayat_penyakit' => ['sometimes', 'boolean'],
            'bagikan_obat_rutin' => ['sometimes', 'boolean'],
            'bagikan_dokumen_medis' => ['sometimes', 'boolean'],
        ]);

        // Belum punya profil: dibuat. Sudah punya: diperbarui. user_id terisi dari relasi.
        $profil = $request->user()->profilKesehatan()->updateOrCreate([], $data);

        return response()->json($profil->refresh());
    }
}
