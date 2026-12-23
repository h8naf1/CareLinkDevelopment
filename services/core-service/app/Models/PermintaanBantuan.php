<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property int $user_id
 * @property int $kategori_id
 * @property float $latitude
 * @property float $longitude
 * @property string|null $catatan_singkat
 * @property string $status diminta|penolong_menuju|selesai|dibatalkan
 * @property CarbonImmutable $waktu_mulai
 * @property CarbonImmutable|null $waktu_selesai
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
class PermintaanBantuan extends Model
{
    /**
     * Alur status (hanya boleh maju):
     * diminta -> penolong_menuju -> selesai, dan dari dua status aktif boleh ke dibatalkan.
     */
    public const STATUS_AKTIF = ['diminta', 'penolong_menuju'];

    /** Kolom kategori yang dikirim bersama permintaan (REST). Tambah kolom di sini saja. */
    public const KATEGORI_RINGKAS = 'kategori:id,kode,nama_kategori,ikon';

    protected $table = 'permintaan_bantuan';

    // user_id dan status diisi server, bukan dari input.
    protected $fillable = ['kategori_id', 'latitude', 'longitude', 'catatan_singkat'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'latitude' => 'float',
            'longitude' => 'float',
            'waktu_mulai' => 'datetime',
            'waktu_selesai' => 'datetime',
        ];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return BelongsTo<KategoriDarurat, $this> */
    public function kategori(): BelongsTo
    {
        return $this->belongsTo(KategoriDarurat::class, 'kategori_id');
    }

    /** @return HasMany<ResponPenolong, $this> */
    public function respon(): HasMany
    {
        return $this->hasMany(ResponPenolong::class, 'permintaan_id');
    }

    public function masihAktif(): bool
    {
        return in_array($this->status, self::STATUS_AKTIF, true);
    }
}
