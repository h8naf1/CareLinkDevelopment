<?php

namespace App\Events;

use App\Models\PermintaanBantuan;
use Illuminate\Broadcasting\Channel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;

/**
 * SOS baru, disiarkan ke channel publik "darurat".
 * ShouldBroadcastNow: langsung dikirim, tidak lewat queue (tidak ada queue worker di Docker).
 */
class PermintaanDibuat implements ShouldBroadcastNow
{
    use Dispatchable;

    public function __construct(public PermintaanBantuan $permintaan) {}

    /** @return array<int, Channel> */
    public function broadcastOn(): array
    {
        return [new Channel('darurat')];
    }

    public function broadcastAs(): string
    {
        return 'permintaan.dibuat';
    }

    /**
     * Channel publik: tanpa user_id, nama, telepon, maupun catatan korban.
     *
     * @return array<string, mixed>
     */
    public function broadcastWith(): array
    {
        $p = $this->permintaan;
        // Query terpisah (bukan load) supaya model milik controller tidak ikut berubah.
        $kategori = $p->kategori()->first(['id', 'nama_kategori', 'ikon']);

        return [
            'id' => $p->id,
            'kategori' => [
                'nama' => $kategori?->nama_kategori,
                'ikon' => $kategori?->ikon,
            ],
            'latitude' => $p->latitude,
            'longitude' => $p->longitude,
            'status' => $p->status,
            'waktu_mulai' => $p->waktu_mulai->toISOString(),
        ];
    }
}
