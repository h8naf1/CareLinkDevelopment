<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $user_id
 * @property string $nama_kontak
 * @property string $hubungan
 * @property string $nomor_telepon
 * @property bool $bagikan_saat_darurat
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
class KontakDarurat extends Model
{
    protected $table = 'kontak_darurat';

    // user_id tidak boleh diisi dari input: selalu diambil dari token lewat relasi.
    protected $fillable = ['nama_kontak', 'hubungan', 'nomor_telepon', 'bagikan_saat_darurat'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'bagikan_saat_darurat' => 'boolean',
        ];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
