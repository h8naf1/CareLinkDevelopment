<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $permintaan_id
 * @property int $penolong_id
 * @property float $latitude_penolong
 * @property float $longitude_penolong
 * @property string $status_respon menuju|tiba|selesai
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
class ResponPenolong extends Model
{
    /** Alur status respon, hanya boleh maju: menuju -> tiba -> selesai. */
    public const URUTAN = ['menuju' => 0, 'tiba' => 1, 'selesai' => 2];

    protected $table = 'respon_penolong';

    // permintaan_id, penolong_id, dan status_respon diisi server.
    protected $fillable = ['latitude_penolong', 'longitude_penolong'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'latitude_penolong' => 'float',
            'longitude_penolong' => 'float',
        ];
    }

    /** @return BelongsTo<PermintaanBantuan, $this> */
    public function permintaan(): BelongsTo
    {
        return $this->belongsTo(PermintaanBantuan::class, 'permintaan_id');
    }

    /** @return BelongsTo<User, $this> */
    public function penolong(): BelongsTo
    {
        return $this->belongsTo(User::class, 'penolong_id');
    }
}
