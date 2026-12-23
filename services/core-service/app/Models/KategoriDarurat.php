<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $kode
 * @property string $nama_kategori
 * @property string|null $ikon
 * @property string|null $deskripsi
 * @property bool $aktif
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
class KategoriDarurat extends Model
{
    protected $table = 'kategori_darurat';

    protected $fillable = ['kode', 'nama_kategori', 'ikon', 'deskripsi', 'aktif'];

    protected function casts(): array
    {
        return ['aktif' => 'boolean'];
    }
}
