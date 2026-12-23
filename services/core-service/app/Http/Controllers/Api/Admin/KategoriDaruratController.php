<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\KategoriDarurat;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class KategoriDaruratController extends Controller
{
    /** Semua kategori, termasuk yang nonaktif (berbeda dengan GET /kategori-darurat untuk publik). */
    public function index(): JsonResponse
    {
        return response()->json(KategoriDarurat::orderBy('id')->get());
    }

    /** Tambah kategori. Kode wajib, unik, dan tidak bisa diubah setelah dibuat. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'kode' => ['required', 'string', 'max:50', 'regex:/^[a-z0-9]+(_[a-z0-9]+)*$/', 'unique:kategori_darurat,kode'],
            'nama_kategori' => ['required', 'string', 'max:80', 'unique:kategori_darurat,nama_kategori'],
            'ikon' => ['nullable', 'string', 'max:100'],
            'deskripsi' => ['nullable', 'string', 'max:255'],
        ]);

        // refresh(): baca ulang dari database supaya nilai default (aktif = true) ikut terkirim.
        return response()->json(KategoriDarurat::create($data)->refresh(), 201);
    }

    /**
     * Ubah nama, ikon, deskripsi, atau aktif.
     * "kode" sengaja tidak ada di daftar validasi, jadi diabaikan.
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $kategori = KategoriDarurat::findOrFail($id);

        $data = $request->validate([
            'nama_kategori' => ['sometimes', 'required', 'string', 'max:80',
                Rule::unique('kategori_darurat', 'nama_kategori')->ignore($kategori->id)],
            'ikon' => ['sometimes', 'nullable', 'string', 'max:100'],
            'deskripsi' => ['sometimes', 'nullable', 'string', 'max:255'],
            'aktif' => ['sometimes', 'boolean'],
        ]);

        $kategori->update($data);

        return response()->json($kategori);
    }
}
