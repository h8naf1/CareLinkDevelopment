<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * Data dummy dari dump CareLink.sql, hanya untuk lokal dan demo.
 * Semua akun bisa login dengan password: password123
 * Urutan insert mengikuti FK: users -> profil -> kontak -> permintaan -> respon.
 */
class DemoSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();
        $password = Hash::make('password123');

        // Setiap baris memakai kunci yang sama, karena insert banyak baris
        // sekaligus mengambil daftar kolom dari baris pertama.
        $user = fn (array $data) => array_merge([
            'password' => $password,
            'role' => 'user',
            'latitude' => null,
            'longitude' => null,
            'izin_lokasi' => false,
            'izin_notifikasi' => false,
            'tampilkan_pin' => true,
            'foto_profil_path' => null,
            'push_subscription' => null,
            'created_at' => $now,
            'updated_at' => $now,
        ], $data);

        DB::table('users')->insert([
            $user(['id' => 1, 'name' => 'Hanafi', 'email' => 'hanafi@carelink.id', 'no_telepon' => '0812000001', 'latitude' => -7.6875, 'longitude' => 110.4136, 'izin_lokasi' => true, 'izin_notifikasi' => true, 'tampilkan_pin' => true, 'foto_profil_path' => 'avatars/u1.jpg', 'push_subscription' => 'sub_1']),
            $user(['id' => 2, 'name' => 'Aufaa', 'email' => 'aufaa@carelink.id', 'no_telepon' => '0812000002', 'latitude' => -7.6881, 'longitude' => 110.4142, 'izin_lokasi' => true, 'izin_notifikasi' => true, 'tampilkan_pin' => true, 'foto_profil_path' => 'avatars/u2.jpg', 'push_subscription' => 'sub_2']),
            $user(['id' => 3, 'name' => 'Zenifen', 'email' => 'zenifen@carelink.id', 'no_telepon' => '0812000003', 'latitude' => -7.6890, 'longitude' => 110.4150, 'izin_lokasi' => true, 'izin_notifikasi' => true, 'tampilkan_pin' => true, 'push_subscription' => 'sub_3']),
            $user(['id' => 4, 'name' => 'Dzakki', 'email' => 'dzakki@carelink.id', 'no_telepon' => '0812000004', 'latitude' => -7.6902, 'longitude' => 110.4128, 'izin_lokasi' => true, 'izin_notifikasi' => false, 'tampilkan_pin' => true]),
            $user(['id' => 5, 'name' => 'Tahta', 'email' => 'tahta@carelink.id', 'no_telepon' => '0812000005', 'latitude' => -7.6865, 'longitude' => 110.4161, 'izin_lokasi' => true, 'izin_notifikasi' => true, 'tampilkan_pin' => false, 'foto_profil_path' => 'avatars/u5.jpg', 'push_subscription' => 'sub_5']),
            $user(['id' => 6, 'name' => 'Fajar', 'email' => 'fajar@carelink.id', 'no_telepon' => '0812000006', 'izin_lokasi' => false, 'izin_notifikasi' => false, 'tampilkan_pin' => false]),
            $user(['id' => 7, 'name' => 'Admin CareLink', 'email' => 'admin@carelink.id', 'no_telepon' => '0812000007', 'role' => 'admin']),
        ]);

        $profil = fn (array $data) => array_merge(['created_at' => $now, 'updated_at' => $now], $data);

        DB::table('profil_kesehatan')->insert([
            $profil(['id' => 1, 'user_id' => 1, 'golongan_darah' => 'O', 'alergi' => 'Debu', 'riwayat_penyakit' => 'Asma ringan', 'obat_rutin' => 'Inhaler', 'catatan_medis' => null, 'dokumen_medis_path' => null, 'bagikan_golongan_darah' => true, 'bagikan_alergi' => true, 'bagikan_riwayat_penyakit' => true, 'bagikan_obat_rutin' => true, 'bagikan_dokumen_medis' => false]),
            $profil(['id' => 2, 'user_id' => 2, 'golongan_darah' => 'A', 'alergi' => null, 'riwayat_penyakit' => null, 'obat_rutin' => null, 'catatan_medis' => 'Sehat', 'dokumen_medis_path' => null, 'bagikan_golongan_darah' => true, 'bagikan_alergi' => false, 'bagikan_riwayat_penyakit' => false, 'bagikan_obat_rutin' => false, 'bagikan_dokumen_medis' => false]),
            $profil(['id' => 3, 'user_id' => 3, 'golongan_darah' => 'B', 'alergi' => 'Seafood', 'riwayat_penyakit' => 'Maag', 'obat_rutin' => 'Antasida', 'catatan_medis' => null, 'dokumen_medis_path' => 'docs/u3.pdf', 'bagikan_golongan_darah' => true, 'bagikan_alergi' => true, 'bagikan_riwayat_penyakit' => true, 'bagikan_obat_rutin' => false, 'bagikan_dokumen_medis' => true]),
            $profil(['id' => 4, 'user_id' => 4, 'golongan_darah' => 'AB', 'alergi' => 'Penisilin', 'riwayat_penyakit' => 'Hipertensi', 'obat_rutin' => 'Amlodipin', 'catatan_medis' => 'Cek tensi', 'dokumen_medis_path' => null, 'bagikan_golongan_darah' => true, 'bagikan_alergi' => true, 'bagikan_riwayat_penyakit' => false, 'bagikan_obat_rutin' => true, 'bagikan_dokumen_medis' => false]),
            $profil(['id' => 5, 'user_id' => 5, 'golongan_darah' => 'O', 'alergi' => null, 'riwayat_penyakit' => 'Alergi dingin', 'obat_rutin' => null, 'catatan_medis' => null, 'dokumen_medis_path' => null, 'bagikan_golongan_darah' => true, 'bagikan_alergi' => false, 'bagikan_riwayat_penyakit' => true, 'bagikan_obat_rutin' => false, 'bagikan_dokumen_medis' => false]),
        ]);

        DB::table('kontak_darurat')->insert([
            ['id' => 1, 'user_id' => 1, 'nama_kontak' => 'Bapak Budi', 'hubungan' => 'Ayah', 'nomor_telepon' => '0813000001', 'bagikan_saat_darurat' => true, 'created_at' => $now, 'updated_at' => $now],
            ['id' => 2, 'user_id' => 2, 'nama_kontak' => 'Ibu Sari', 'hubungan' => 'Ibu', 'nomor_telepon' => '0813000002', 'bagikan_saat_darurat' => true, 'created_at' => $now, 'updated_at' => $now],
            ['id' => 3, 'user_id' => 3, 'nama_kontak' => 'Raka', 'hubungan' => 'Kakak', 'nomor_telepon' => '0813000003', 'bagikan_saat_darurat' => true, 'created_at' => $now, 'updated_at' => $now],
            ['id' => 4, 'user_id' => 4, 'nama_kontak' => 'Dina', 'hubungan' => 'Adik', 'nomor_telepon' => '0813000004', 'bagikan_saat_darurat' => false, 'created_at' => $now, 'updated_at' => $now],
            ['id' => 5, 'user_id' => 5, 'nama_kontak' => 'Pak Hendra', 'hubungan' => 'Paman', 'nomor_telepon' => '0813000005', 'bagikan_saat_darurat' => true, 'created_at' => $now, 'updated_at' => $now],
        ]);

        // kategori_id merujuk ke urutan KategoriDaruratSeeder (1 Pingsan, 2 Sesak Napas, 3 Kecelakaan, 6 Luka Bakar).
        DB::table('permintaan_bantuan')->insert([
            ['id' => 1, 'user_id' => 1, 'kategori_id' => 1, 'latitude' => -7.6875, 'longitude' => 110.4136, 'catatan_singkat' => 'Pingsan di depan kantin', 'status' => 'selesai', 'waktu_mulai' => '2026-12-01 02:00:00', 'waktu_selesai' => '2026-12-01 02:25:00', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 2, 'user_id' => 2, 'kategori_id' => 2, 'latitude' => -7.6881, 'longitude' => 110.4142, 'catatan_singkat' => 'Asma kambuh butuh inhaler', 'status' => 'selesai', 'waktu_mulai' => '2026-12-02 07:10:00', 'waktu_selesai' => '2026-12-02 07:30:00', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 3, 'user_id' => 3, 'kategori_id' => 3, 'latitude' => -7.6890, 'longitude' => 110.4150, 'catatan_singkat' => 'Terjatuh dari motor di parkiran', 'status' => 'penolong_menuju', 'waktu_mulai' => '2026-12-05 03:15:00', 'waktu_selesai' => null, 'created_at' => $now, 'updated_at' => $now],
            ['id' => 4, 'user_id' => 4, 'kategori_id' => 1, 'latitude' => -7.6902, 'longitude' => 110.4128, 'catatan_singkat' => 'Pusing berat hampir pingsan', 'status' => 'diminta', 'waktu_mulai' => '2026-12-06 01:00:00', 'waktu_selesai' => null, 'created_at' => $now, 'updated_at' => $now],
            ['id' => 5, 'user_id' => 5, 'kategori_id' => 6, 'latitude' => -7.6865, 'longitude' => 110.4161, 'catatan_singkat' => 'Tersiram air panas di lab', 'status' => 'selesai', 'waktu_mulai' => '2026-12-06 06:00:00', 'waktu_selesai' => '2026-12-06 06:20:00', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 6, 'user_id' => 1, 'kategori_id' => 2, 'latitude' => -7.6877, 'longitude' => 110.4139, 'catatan_singkat' => 'Sesak napas setelah lari', 'status' => 'penolong_menuju', 'waktu_mulai' => '2026-12-07 00:45:00', 'waktu_selesai' => null, 'created_at' => $now, 'updated_at' => $now],
        ]);

        DB::table('respon_penolong')->insert([
            ['id' => 1, 'permintaan_id' => 1, 'penolong_id' => 2, 'latitude_penolong' => -7.6876, 'longitude_penolong' => 110.4137, 'status_respon' => 'selesai', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 2, 'permintaan_id' => 1, 'penolong_id' => 3, 'latitude_penolong' => -7.6878, 'longitude_penolong' => 110.4139, 'status_respon' => 'selesai', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 3, 'permintaan_id' => 2, 'penolong_id' => 1, 'latitude_penolong' => -7.6880, 'longitude_penolong' => 110.4140, 'status_respon' => 'selesai', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 4, 'permintaan_id' => 2, 'penolong_id' => 4, 'latitude_penolong' => -7.6885, 'longitude_penolong' => 110.4145, 'status_respon' => 'selesai', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 5, 'permintaan_id' => 3, 'penolong_id' => 2, 'latitude_penolong' => -7.6891, 'longitude_penolong' => 110.4151, 'status_respon' => 'menuju', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 6, 'permintaan_id' => 3, 'penolong_id' => 5, 'latitude_penolong' => -7.6890, 'longitude_penolong' => 110.4150, 'status_respon' => 'tiba', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 7, 'permintaan_id' => 5, 'penolong_id' => 2, 'latitude_penolong' => -7.6866, 'longitude_penolong' => 110.4160, 'status_respon' => 'selesai', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 8, 'permintaan_id' => 6, 'penolong_id' => 6, 'latitude_penolong' => -7.6879, 'longitude_penolong' => 110.4141, 'status_respon' => 'menuju', 'created_at' => $now, 'updated_at' => $now],
        ]);
    }
}
