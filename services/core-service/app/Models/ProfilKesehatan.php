<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $user_id
 * @property string|null $golongan_darah
 * @property string|null $alergi
 * @property string|null $riwayat_penyakit
 * @property string|null $obat_rutin
 * @property string|null $catatan_medis
 * @property string|null $dokumen_medis_path
 * @property bool $bagikan_golongan_darah
 * @property bool $bagikan_alergi
 * @property bool $bagikan_riwayat_penyakit
 * @property bool $bagikan_obat_rutin
 * @property bool $bagikan_dokumen_medis
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
class ProfilKesehatan extends Model
{
    protected $table = 'profil_kesehatan';

    // user_id tidak boleh diisi dari input: selalu diambil dari token lewat relasi.
    // dokumen_medis_path diisi oleh fitur unggah file, bukan diketik manual.
    protected $fillable = ['golongan_darah', 'alergi', 'riwayat_penyakit', 'obat_rutin', 'catatan_medis',
        'bagikan_golongan_darah', 'bagikan_alergi', 'bagikan_riwayat_penyakit', 'bagikan_obat_rutin', 'bagikan_dokumen_medis'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'bagikan_golongan_darah' => 'boolean',
            'bagikan_alergi' => 'boolean',
            'bagikan_riwayat_penyakit' => 'boolean',
            'bagikan_obat_rutin' => 'boolean',
            'bagikan_dokumen_medis' => 'boolean',
        ];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Inti fitur privasi: hanya kolom yang diizinkan pemiliknya.
     * catatan_medis tidak punya saklar, jadi tidak pernah dikirim ke penolong.
     *
     * @return array<string, string|null>
     */
    public function dataUntukPenolong(): array
    {
        $izin = [
            'golongan_darah' => 'bagikan_golongan_darah',
            'alergi' => 'bagikan_alergi',
            'riwayat_penyakit' => 'bagikan_riwayat_penyakit',
            'obat_rutin' => 'bagikan_obat_rutin',
            'dokumen_medis_path' => 'bagikan_dokumen_medis',
        ];

        $hasil = [];
        foreach ($izin as $kolom => $saklar) {
            if ($this->$saklar) {
                $hasil[$kolom] = $this->$kolom;
            }
        }

        return $hasil;
    }
}
