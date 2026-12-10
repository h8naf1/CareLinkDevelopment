<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:100', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'no_telepon' => ['required', 'string', 'max:20'],
        ]);

        // Password di-hash otomatis oleh cast 'hashed' di model User.
        $user = User::create($data);
        // Ambil ulang dari database supaya role dan izin_* (nilai default) ikut terkirim.
        $user->refresh();

        return response()->json([
            'token' => $user->createToken('carelink')->plainTextToken,
            'user' => $user,
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $data['email'])->first();

        // Pesan sengaja sama untuk email tidak terdaftar dan password salah.
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => 'Email atau kata sandi salah.',
            ]);
        }

        return response()->json([
            'token' => $user->createToken('carelink')->plainTextToken,
            'user' => $user,
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Berhasil keluar.']);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json($request->user());
    }

    /** Kontrak A5: mengubah saklar izin. Boleh sebagian; kolom lain tidak bisa diubah dari sini. */
    public function pengaturan(Request $request): JsonResponse
    {
        $data = $request->validate([
            'izin_lokasi' => ['sometimes', 'boolean'],
            'izin_notifikasi' => ['sometimes', 'boolean'],
            'tampilkan_pin' => ['sometimes', 'boolean'],
        ]);

        $user = $request->user();
        $user->update($data);

        return response()->json($user->refresh());
    }
}
