<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class KategoriDaruratSeeder extends Seeder
{
    /**
     * Data wajib (juga di production): tanpa kategori, tombol SOS tidak bisa dipakai.
     * Hanya menambah kategori yang belum ada (insertOrIgnore berdasarkan kode),
     * supaya perubahan dari admin tidak tertimpa saat container start ulang.
     */
    public function run(): void
    {
        $now = now();
        $kategori = [
            ['pingsan', 'Pingsan', 'ico_pingsan.svg', 'Penurunan kesadaran mendadak'],
            ['sesak_napas', 'Sesak Napas', 'ico_sesak.svg', 'Kesulitan bernapas atau serangan asma'],
            ['kecelakaan_lalu_lintas', 'Kecelakaan', 'ico_kecelakaan.svg', 'Luka jatuh atau benturan di jalan'],
            ['kejang', 'Kejang', 'ico_kejang.svg', 'Kejang mendadak atau epilepsi'],
            ['perdarahan', 'Perdarahan', 'ico_darah.svg', 'Luka terbuka dengan perdarahan aktif'],
            ['luka_bakar', 'Luka Bakar', 'ico_bakar.svg', 'Luka akibat panas atau bahan kimia'],
            ['lainnya', 'Lainnya', 'ico_lainnya.svg', 'Kondisi darurat medis lainnya'],
        ];

        foreach ($kategori as [$kode, $nama, $ikon, $deskripsi]) {
            DB::table('kategori_darurat')->insertOrIgnore([
                'kode' => $kode,
                'nama_kategori' => $nama,
                'ikon' => $ikon,
                'deskripsi' => $deskripsi,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }
    }
}
