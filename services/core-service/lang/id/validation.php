<?php

/*
|--------------------------------------------------------------------------
| Pesan validasi bahasa Indonesia
|--------------------------------------------------------------------------
| Hanya aturan yang dipakai CareLink. Aturan lain kembali ke bahasa Inggris
| (fallback_locale). Sengaja tidak memakai paket terjemahan dari Composer,
| supaya composer.lock milik bersama tidak berubah hanya untuk belasan kalimat.
|
| :Attribute (huruf besar) = nama kolom diawali huruf kapital.
*/

return [

    'between' => [
        'numeric' => ':Attribute harus bernilai antara :min dan :max.',
        'string' => ':Attribute harus berisi antara :min dan :max karakter.',
    ],
    'boolean' => ':Attribute harus bernilai benar atau salah.',
    'email' => ':Attribute harus berupa alamat email yang valid.',
    'exists' => ':Attribute yang dipilih tidak tersedia.',
    'in' => ':Attribute yang dipilih tidak valid.',
    'integer' => ':Attribute harus berupa bilangan bulat.',
    'max' => [
        'numeric' => ':Attribute tidak boleh lebih dari :max.',
        'string' => ':Attribute tidak boleh lebih dari :max karakter.',
    ],
    'min' => [
        'numeric' => ':Attribute minimal :min.',
        'string' => ':Attribute minimal :min karakter.',
    ],
    'numeric' => ':Attribute harus berupa angka.',
    'required' => ':Attribute wajib diisi.',
    'string' => ':Attribute harus berupa teks.',
    'unique' => ':Attribute sudah dipakai.',

    /*
    | Nama kolom yang "manusiawi".
    */
    'attributes' => [
        // Akun
        'name' => 'nama',
        'email' => 'email',
        'password' => 'kata sandi',
        'no_telepon' => 'nomor telepon',
        'izin_lokasi' => 'izin lokasi',
        'izin_notifikasi' => 'izin notifikasi',
        'tampilkan_pin' => 'tampilkan pin',

        // Profil kesehatan
        'golongan_darah' => 'golongan darah',
        'alergi' => 'alergi',
        'riwayat_penyakit' => 'riwayat penyakit',
        'obat_rutin' => 'obat rutin',
        'catatan_medis' => 'catatan medis',
        'bagikan_golongan_darah' => 'izin berbagi golongan darah',
        'bagikan_alergi' => 'izin berbagi alergi',
        'bagikan_riwayat_penyakit' => 'izin berbagi riwayat penyakit',
        'bagikan_obat_rutin' => 'izin berbagi obat rutin',
        'bagikan_dokumen_medis' => 'izin berbagi dokumen medis',

        // Kontak darurat
        'nama_kontak' => 'nama kontak',
        'hubungan' => 'hubungan',
        'nomor_telepon' => 'nomor telepon',
        'bagikan_saat_darurat' => 'izin berbagi saat darurat',

        // SOS dan respon
        'kategori_id' => 'kategori darurat',
        'latitude' => 'latitude',
        'longitude' => 'longitude',
        'catatan_singkat' => 'catatan singkat',
        'lat' => 'latitude',
        'lng' => 'longitude',
        'radius' => 'radius',
        'latitude_penolong' => 'latitude penolong',
        'longitude_penolong' => 'longitude penolong',
        'status_respon' => 'status respon',
    ],

];
