<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class KategoriDaruratSeeder extends Seeder
{
    /**
     * Data wajib (juga di production): tanpa kategori, tombol SOS tidak bisa dipakai.
     * Aman dijalankan berkali-kali karena memakai updateOrInsert.
     */
    public function run(): void
    {
        $now = now();
        $kategori = [
            ['Pingsan', 'ico_pingsan.svg', 'Penurunan kesadaran mendadak'],
            ['Sesak Napas', 'ico_sesak.svg', 'Kesulitan bernapas atau serangan asma'],
            ['Kecelakaan', 'ico_kecelakaan.svg', 'Luka jatuh atau benturan di jalan'],
            ['Kejang', 'ico_kejang.svg', 'Kejang mendadak atau epilepsi'],
            ['Pendarahan', 'ico_darah.svg', 'Luka terbuka dengan pendarahan aktif'],
            ['Luka Bakar', 'ico_bakar.svg', 'Luka akibat panas atau bahan kimia'],
            ['Lainnya', 'ico_lainnya.svg', 'Kondisi darurat medis lainnya'],
        ];

        foreach ($kategori as [$nama, $ikon, $deskripsi]) {
            DB::table('kategori_darurat')->updateOrInsert(
                ['nama_kategori' => $nama],
                ['ikon' => $ikon, 'deskripsi' => $deskripsi, 'created_at' => $now, 'updated_at' => $now],
            );
        }
    }
}
