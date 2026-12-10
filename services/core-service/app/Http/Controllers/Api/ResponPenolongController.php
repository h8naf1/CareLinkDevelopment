<?php

namespace App\Http\Controllers\Api;

use App\Events\ResponPenolongDiperbarui;
use App\Events\StatusPermintaanBerubah;
use App\Http\Controllers\Controller;
use App\Models\PermintaanBantuan;
use App\Models\ResponPenolong;
use App\Support\Siaran;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ResponPenolongController extends Controller
{
    /** Penolong menekan "Saya bantu". */
    public function store(Request $request, string $id): JsonResponse
    {
        $data = $request->validate([
            'latitude_penolong' => ['required', 'numeric', 'between:-90,90'],
            'longitude_penolong' => ['required', 'numeric', 'between:-180,180'],
        ]);

        $userId = $request->user()->id;

        [$respon, $permintaan, $statusBerubah] = DB::transaction(function () use ($id, $userId, $data) {
            // Kunci baris permintaan supaya dua penolong yang menekan bersamaan
            // tidak sama-sama membaca status lama.
            $permintaan = PermintaanBantuan::lockForUpdate()->findOrFail($id);

            abort_if($permintaan->user_id === $userId, 403, 'Anda tidak bisa merespons permintaan sendiri.');
            abort_unless($permintaan->masihAktif(), 409, 'Permintaan ini sudah tidak aktif.');
            abort_if(
                $permintaan->respon()->where('penolong_id', $userId)->exists(),
                409,
                'Anda sudah merespons permintaan ini.'
            );

            $respon = new ResponPenolong($data);
            $respon->permintaan_id = $permintaan->id;
            $respon->penolong_id = $userId;
            $respon->save();

            $statusBerubah = false;
            if ($permintaan->status === 'diminta') {
                $permintaan->status = 'penolong_menuju';
                $permintaan->save();
                $statusBerubah = true;
            }

            return [$respon, $permintaan, $statusBerubah];
        });

        // Siaran dikirim setelah transaksi selesai, supaya browser tidak menerima
        // kabar tentang data yang ternyata batal disimpan.
        $respon->refresh();
        if ($statusBerubah) {
            Siaran::kirim(new StatusPermintaanBerubah($permintaan));
        }
        Siaran::kirim(new ResponPenolongDiperbarui($respon));

        return response()->json($respon, 201);
    }

    /** Penolong memperbarui lokasi dan/atau status (hanya boleh maju). */
    public function update(Request $request, string $id): JsonResponse
    {
        $respon = ResponPenolong::findOrFail($id);
        abort_unless($respon->penolong_id === $request->user()->id, 403, 'Bukan respon Anda.');
        // Setelah permintaan berakhir, lokasi penolong tidak relevan lagi dan tidak boleh terus dikirim.
        // permintaan()->first() (bukan ->permintaan) supaya data permintaan tidak ikut di balasan JSON.
        abort_unless($respon->permintaan()->first()?->masihAktif(), 409, 'Permintaan ini sudah tidak aktif.');

        $data = $request->validate([
            'latitude_penolong' => ['sometimes', 'numeric', 'between:-90,90'],
            'longitude_penolong' => ['sometimes', 'numeric', 'between:-180,180'],
            'status_respon' => ['sometimes', Rule::in(array_keys(ResponPenolong::URUTAN))],
        ]);

        if (isset($data['status_respon'])
            && ResponPenolong::URUTAN[$data['status_respon']] < ResponPenolong::URUTAN[$respon->status_respon]) {
            throw ValidationException::withMessages([
                'status_respon' => "Status tidak boleh mundur dari {$respon->status_respon} ke {$data['status_respon']}.",
            ]);
        }

        $respon->fill($data);
        if (isset($data['status_respon'])) {
            $respon->status_respon = $data['status_respon'];
        }
        $respon->save();

        Siaran::kirim(new ResponPenolongDiperbarui($respon));

        return response()->json($respon);
    }
}
