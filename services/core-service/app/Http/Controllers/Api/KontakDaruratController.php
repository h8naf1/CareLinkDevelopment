<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/**
 * Semua pencarian lewat $request->user()->kontakDarurat(), jadi user hanya bisa
 * menyentuh kontak miliknya sendiri. Kontak milik orang lain menghasilkan 404.
 */
class KontakDaruratController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json($request->user()->kontakDarurat);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'nama_kontak' => ['required', 'string', 'max:100'],
            'hubungan' => ['required', 'string', 'max:50'],
            'nomor_telepon' => ['required', 'string', 'max:20'],
            'bagikan_saat_darurat' => ['sometimes', 'boolean'],
        ]);

        $kontak = $request->user()->kontakDarurat()->create($data);

        return response()->json($kontak->refresh(), 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $kontak = $request->user()->kontakDarurat()->findOrFail($id);

        $data = $request->validate([
            'nama_kontak' => ['sometimes', 'string', 'max:100'],
            'hubungan' => ['sometimes', 'string', 'max:50'],
            'nomor_telepon' => ['sometimes', 'string', 'max:20'],
            'bagikan_saat_darurat' => ['sometimes', 'boolean'],
        ]);

        $kontak->update($data);

        return response()->json($kontak);
    }

    public function destroy(Request $request, string $id): Response
    {
        $kontak = $request->user()->kontakDarurat()->findOrFail($id);
        $kontak->delete();

        return response()->noContent();
    }
}
