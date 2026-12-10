<?php

namespace App\Events;

use App\Models\PermintaanBantuan;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;

/**
 * Status permintaan berubah (penolong_menuju, selesai, dibatalkan).
 * Channel publik "darurat" supaya peta calon penolong bisa menghapus pin,
 * dan channel privat permintaan.{id} untuk korban dan penolongnya.
 */
class StatusPermintaanBerubah implements ShouldBroadcastNow
{
    use Dispatchable;

    public function __construct(public PermintaanBantuan $permintaan) {}

    /** @return array<int, Channel> */
    public function broadcastOn(): array
    {
        return [
            new Channel('darurat'),
            new PrivateChannel('permintaan.'.$this->permintaan->id),
        ];
    }

    public function broadcastAs(): string
    {
        return 'permintaan.status';
    }

    /** @return array<string, mixed> */
    public function broadcastWith(): array
    {
        return [
            'id' => $this->permintaan->id,
            'status' => $this->permintaan->status,
            'waktu_selesai' => $this->permintaan->waktu_selesai?->toISOString(),
        ];
    }
}
