<?php

namespace App\Events;

use App\Models\PermintaanBantuan;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;

/**
 * SOS baru, disiarkan ke channel privat "darurat" (semua user yang login, kontrak A1),
 * supaya koordinat orang yang minta tolong tidak bisa dipantau tanpa login.
 * ShouldBroadcastNow: langsung dikirim, tidak lewat queue (tidak ada queue worker di Docker).
 */
class PermintaanDibuat implements ShouldBroadcastNow
{
    use Dispatchable;

    public function __construct(public PermintaanBantuan $permintaan) {}

    /** @return array<int, PrivateChannel> */
    public function broadcastOn(): array
    {
        return [new PrivateChannel('darurat')];
    }

    public function broadcastAs(): string
    {
        return 'permintaan.dibuat';
    }

    /**
     * Dikirim ke semua user login: tanpa user_id, nama, telepon, maupun catatan korban.
     * Nama field sama dengan REST (nama_kategori), kontrak A6.
     *
     * @return array<string, mixed>
     */
    public function broadcastWith(): array
    {
        $p = $this->permintaan;
        // Query terpisah (bukan load) supaya model milik controller tidak ikut berubah.
        $kategori = $p->kategori()->first(['id', 'kode', 'nama_kategori', 'ikon']);

        return [
            'id' => $p->id,
            'kategori' => [
                'kode' => $kategori?->kode,
                'nama_kategori' => $kategori?->nama_kategori,
                'ikon' => $kategori?->ikon,
            ],
            'latitude' => $p->latitude,
            'longitude' => $p->longitude,
            'status' => $p->status,
            'waktu_mulai' => $p->waktu_mulai->toISOString(),
        ];
    }
}
