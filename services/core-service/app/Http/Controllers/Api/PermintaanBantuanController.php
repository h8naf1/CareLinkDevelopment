<?php

namespace App\Http\Controllers\Api;

use App\Events\PermintaanDibuat;
use App\Events\StatusPermintaanBerubah;
use App\Http\Controllers\Controller;
use App\Models\PermintaanBantuan;
use App\Support\Siaran;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class PermintaanBantuanController extends Controller
{
    /** Tombol SOS: membuat permintaan bantuan baru. */
    public function store(Request $request): JsonResponse
    {
        // Kategori harus ada DAN aktif: kategori yang dinonaktifkan admin tidak bisa dipakai SOS baru.
        $data = $request->validate([
            'kategori_id' => ['required', 'integer', Rule::exists('kategori_darurat', 'id')->where('aktif', true)],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'catatan_singkat' => ['nullable', 'string', 'max:500'],
        ]);

        $user = $request->user();

        // Satu orang hanya boleh punya satu permintaan aktif.
        $masihAda = PermintaanBantuan::where('user_id', $user->id)
            ->whereIn('status', PermintaanBantuan::STATUS_AKTIF)
            ->exists();
        abort_if($masihAda, 409, 'Anda masih memiliki permintaan bantuan yang aktif.');

        $permintaan = new PermintaanBantuan($data);
        $permintaan->user_id = $user->id;
        $permintaan->save();

        // refresh: ambil status dan waktu_mulai yang diisi default database.
        $permintaan->refresh()->load(PermintaanBantuan::KATEGORI_RINGKAS);

        Siaran::kirim(new PermintaanDibuat($permintaan));

        return response()->json($permintaan, 201);
    }

    /**
     * Permintaan aktif di sekitar lokasi penolong, urut dari yang terdekat.
     * Saring dulu dengan kotak (memakai index latitude, longitude),
     * lalu hitung jarak busur dengan rumus cosinus sferis.
     */
    public function sekitar(Request $request): JsonResponse
    {
        $data = $request->validate([
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lng' => ['required', 'numeric', 'between:-180,180'],
            'radius' => ['sometimes', 'integer', 'min:1', 'max:20000'],
        ]);

        $lat = (float) $data['lat'];
        $lng = (float) $data['lng'];
        $radius = (int) ($data['radius'] ?? 5000);

        $dLat = $radius / 111320;
        $dLng = $radius / (111320 * cos(deg2rad($lat)));

        $hasil = PermintaanBantuan::query()
            ->with(PermintaanBantuan::KATEGORI_RINGKAS)
            ->whereIn('status', PermintaanBantuan::STATUS_AKTIF)
            ->where('user_id', '!=', $request->user()->id)
            ->whereBetween('latitude', [$lat - $dLat, $lat + $dLat])
            ->whereBetween('longitude', [$lng - $dLng, $lng + $dLng])
            // Nama, nomor telepon, dan catatan korban sengaja tidak dipilih.
            ->select('id', 'kategori_id', 'latitude', 'longitude', 'status', 'waktu_mulai')
            ->selectRaw(
                '6371000 * ACOS(LEAST(1, COS(RADIANS(?)) * COS(RADIANS(latitude)) * COS(RADIANS(longitude) - RADIANS(?)) + SIN(RADIANS(?)) * SIN(RADIANS(latitude)))) AS jarak_meter',
                [$lat, $lng, $lat]
            )
            ->having('jarak_meter', '<=', $radius)
            ->orderBy('jarak_meter')
            ->limit(50)
            ->get();

        return response()->json($hasil);
    }

    /** Detail permintaan: hanya untuk pemilik atau penolong yang sudah merespons. */
    public function show(Request $request, string $id): JsonResponse
    {
        $permintaan = PermintaanBantuan::findOrFail($id);
        $userId = $request->user()->id;

        $bolehLihat = $permintaan->user_id === $userId
            || $permintaan->respon()->where('penolong_id', $userId)->exists();
        abort_unless($bolehLihat, 403, 'Anda tidak berhak melihat permintaan ini.');

        return response()->json($this->denganDetail($permintaan));
    }

    /**
     * Permintaan aktif milik user yang login, untuk memulihkan layar SOS setelah
     * refresh atau ganti HP. 404 di sini adalah kondisi normal (tidak sedang SOS).
     */
    public function aktif(Request $request): JsonResponse
    {
        $permintaan = PermintaanBantuan::where('user_id', $request->user()->id)
            ->whereIn('status', PermintaanBantuan::STATUS_AKTIF)
            ->latest('id')
            ->first();
        abort_if($permintaan === null, 404, 'Tidak ada permintaan aktif.');

        return response()->json($this->denganDetail($permintaan));
    }

    /**
     * Riwayat SOS yang sudah berakhir, sebagai korban ("minta") dan sebagai penolong ("bantu").
     * Untuk peran "bantu", catatan dan identitas korban sengaja tidak dikirim:
     * akses penolong ke data korban berakhir saat permintaannya berakhir.
     */
    public function riwayat(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $berakhir = ['selesai', 'dibatalkan'];

        $minta = PermintaanBantuan::with(PermintaanBantuan::KATEGORI_RINGKAS)
            ->where('user_id', $userId)
            ->whereIn('status', $berakhir)
            ->get(['id', 'kategori_id', 'catatan_singkat', 'status', 'waktu_mulai', 'waktu_selesai'])
            ->map(fn (PermintaanBantuan $p) => [...$p->toArray(), 'peran' => 'minta']);

        $bantu = PermintaanBantuan::with(PermintaanBantuan::KATEGORI_RINGKAS)
            ->whereHas('respon', fn ($q) => $q->where('penolong_id', $userId))
            ->whereIn('status', $berakhir)
            ->get(['id', 'kategori_id', 'status', 'waktu_mulai', 'waktu_selesai'])
            ->map(fn (PermintaanBantuan $p) => [...$p->toArray(), 'peran' => 'bantu']);

        $riwayat = $minta->concat($bantu)
            ->sortByDesc('waktu_mulai')
            ->take(50)
            ->values();

        return response()->json($riwayat);
    }

    /** Bentuk balasan detail yang sama untuk show dan aktif. */
    private function denganDetail(PermintaanBantuan $permintaan): PermintaanBantuan
    {
        return $permintaan->load([
            PermintaanBantuan::KATEGORI_RINGKAS,
            'respon.penolong:id,name',
        ]);
    }

    public function batal(Request $request, string $id): JsonResponse
    {
        $permintaan = PermintaanBantuan::findOrFail($id);
        abort_unless($permintaan->user_id === $request->user()->id, 403, 'Bukan permintaan Anda.');
        abort_unless($permintaan->masihAktif(), 409, 'Permintaan ini sudah tidak aktif.');

        DB::transaction(function () use ($permintaan) {
            $permintaan->status = 'dibatalkan';
            $permintaan->waktu_selesai = now();
            $permintaan->save();

            // Enum respon tidak punya "dibatalkan"; arti sebenarnya sudah tercatat di
            // permintaan.status. Yang penting penolong tidak terjebak di status "menuju".
            $permintaan->respon()->update(['status_respon' => 'selesai']);
        });

        Siaran::kirim(new StatusPermintaanBerubah($permintaan));

        return response()->json($permintaan);
    }

    /**
     * Menutup SOS. Boleh oleh korban atau penolong yang sudah merespons (kontrak A2),
     * karena korban yang pingsan tidak bisa menekan tombol sendiri.
     */
    public function selesai(Request $request, string $id): JsonResponse
    {
        $userId = $request->user()->id;

        $permintaan = DB::transaction(function () use ($id, $userId) {
            // Dikunci: korban dan penolong bisa menekan "selesai" hampir bersamaan.
            $permintaan = PermintaanBantuan::lockForUpdate()->findOrFail($id);

            $boleh = $permintaan->user_id === $userId
                || $permintaan->respon()->where('penolong_id', $userId)->exists();
            abort_unless($boleh, 403, 'Anda tidak terlibat dalam permintaan ini.');
            abort_unless($permintaan->masihAktif(), 409, 'Permintaan ini sudah tidak aktif.');

            $permintaan->status = 'selesai';
            $permintaan->waktu_selesai = now();
            $permintaan->save();

            $permintaan->respon()->update(['status_respon' => 'selesai']);

            return $permintaan;
        });

        Siaran::kirim(new StatusPermintaanBerubah($permintaan));

        return response()->json($permintaan->load('respon'));
    }

    /**
     * Data medis korban untuk penolong. Syaratnya bukan sekadar login:
     * penolong harus sudah merespons permintaan ini, dan permintaannya masih aktif.
     */
    public function profilKorban(Request $request, string $id): JsonResponse
    {
        $permintaan = PermintaanBantuan::findOrFail($id);

        $sedangMenangani = $permintaan->masihAktif()
            && $permintaan->respon()->where('penolong_id', $request->user()->id)->exists();
        abort_unless($sedangMenangani, 403, 'Anda tidak sedang menangani permintaan ini.');

        $korban = $permintaan->user;

        return response()->json([
            'nama' => $korban->name,
            // Kontrak A3: penolong perlu bisa menelepon korban.
            'no_telepon' => $korban->no_telepon,
            'profil' => $korban->profilKesehatan?->dataUntukPenolong(),
            'kontak_darurat' => $korban->kontakDarurat()
                ->where('bagikan_saat_darurat', true)
                ->get(['nama_kontak', 'hubungan', 'nomor_telepon']),
        ]);
    }
}
