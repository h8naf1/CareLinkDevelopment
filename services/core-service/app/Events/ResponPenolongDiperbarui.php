<?php

namespace App\Events;

use App\Models\ResponPenolong;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;

/**
 * Posisi atau status penolong berubah. Hanya channel privat permintaan.{id},
 * karena posisi penolong hanya boleh dilihat korban dan sesama penolong.
 */
class ResponPenolongDiperbarui implements ShouldBroadcastNow
{
    use Dispatchable;

    public function __construct(public ResponPenolong $respon) {}

    /** @return array<int, PrivateChannel> */
    public function broadcastOn(): array
    {
        return [new PrivateChannel('permintaan.'.$this->respon->permintaan_id)];
    }

    public function broadcastAs(): string
    {
        return 'respon.diperbarui';
    }

    /** @return array<string, mixed> */
    public function broadcastWith(): array
    {
        $r = $this->respon;
        // Query terpisah (bukan load) supaya model milik controller tidak ikut berubah.
        $penolong = $r->penolong()->first(['id', 'name']);

        return [
            'id' => $r->id,
            'penolong' => [
                'id' => $penolong?->id,
                // Sama dengan REST (penolong.name), kontrak A6.
                'name' => $penolong?->name,
            ],
            'latitude_penolong' => $r->latitude_penolong,
            'longitude_penolong' => $r->longitude_penolong,
            'status_respon' => $r->status_respon,
        ];
    }
}
