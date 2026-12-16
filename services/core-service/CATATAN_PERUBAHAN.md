# Catatan Perubahan core-service CareLink

Log berjalan perubahan pada proyek core-service (kode, file, konfigurasi, dependensi).
Setup laptop yang tidak terkait proyek tidak dicatat di sini.
Setiap entri berisi: **apa yang diubah**, **perintah/file yang terlibat**, dan **kenapa**. Waktu dalam WIB.

---

## Kamis, 10 Desember 2026

### 21.25 - Membuat file `.env` lokal
- **Perintah:** `copy .env.example .env` (di `services\core-service`)
- **Penjelasan:** `.env` berisi pengaturan khusus laptop ini (koneksi database, kunci aplikasi, layanan yang aktif). File ini dibuat dari template `.env.example` dan **tidak ikut di-commit** ke Git, karena tiap anggota tim dan Docker punya nilai sendiri.
- **Status:** isi `.env` belum disesuaikan untuk lokal (DB_HOST, DB_DATABASE, dll.) dan `APP_KEY` belum dibuat.

### 21.28 - Memasang dependensi dengan `composer install`
- **Perintah:** `composer install`
- **Hasil percobaan pertama:** gagal pada `laravel/framework` dan `aws/aws-sdk-php` ("Could not delete ..."), karena antivirus 360 Total Security mengunci file saat diekstrak.
- **Penjelasan:** `composer install` membaca `composer.lock` (daftar versi paket yang dikunci tim) lalu memasang persis versi itu, sehingga isi `vendor/` sama di semua laptop dan di Docker. Folder `vendor/` tidak di-commit karena bisa dibuat ulang kapan saja.
- **Keputusan:** **tidak** menjalankan `composer update`, karena perintah itu mengubah `composer.lock` milik bersama tim.

### 21.42 - `composer install` ulang: berhasil
- **Perintah:** `Remove-Item vendor -Recurse -Force`, lalu `composer install` (saat perlindungan 360 ditunda)
- **Hasil:** 148 paket terpasang, autoload dibuat, dan paket Laravel terdeteksi (Sanctum, Reverb, Tinker, Pail, Pest).
- **Penjelasan:** folder `vendor/` yang setengah jadi dihapus dulu supaya Composer memasang dari keadaan bersih. Hasilnya, perintah `php artisan` sekarang bisa dipakai, karena `vendor/autoload.php` sudah ada.
- **Catatan tim:** di Windows dengan antivirus pihak ketiga, tambahkan folder `services\core-service` ke daftar tepercaya antivirus sebelum menjalankan `composer install`.

### 21.42 - Membuat `APP_KEY`
- **Perintah:** `php artisan key:generate`
- **Penjelasan:** perintah ini mengisi `APP_KEY` di `.env` dengan kunci acak. Laravel memakai kunci ini untuk mengenkripsi data seperti cookie dan session. Kunci ini rahasia dan khusus laptop ini, sementara Docker memakai `APP_KEY` sendiri dari `.env` di root repo.

### 21.49 - Menyiapkan database lokal dan menyesuaikan `.env`
- **Database:** membuat database kosong `carelink_core_dev` di MySQL Laragon (user `root`, tanpa password).
- **File:** `services\core-service\.env`

  | Baris | Sebelum (untuk Docker) | Sesudah (untuk lokal) | Alasan |
  |---|---|---|---|
  | `DB_HOST` | `db-core` | `127.0.0.1` | `db-core` hanya dikenal di jaringan Docker; MySQL lokal ada di laptop sendiri |
  | `DB_DATABASE` | `carelink_core` | `carelink_core_dev` | tidak menimpa database hasil impor SQL, karena nanti dipakai `migrate:fresh` |
  | `DB_USERNAME` | `carelink` | `root` | user `carelink` hanya ada di MySQL Docker |
  | `DB_PASSWORD` | `ganti_password_core` | (kosong) | root Laragon tanpa password |
  | `FILESYSTEM_DISK` | `s3` | `local` | MinIO belum menyala; file disimpan di folder `storage` |
  | `BROADCAST_CONNECTION` | `reverb` | `log` | Reverb belum menyala; event cukup ditulis ke log |

- **Dampak ke Docker:** tidak ada. File ini dikecualikan lewat `.dockerignore`, dan Docker memakai `E:\CareLink\.env`.

### 21.54 - Menyesuaikan migration `users` dengan skema CareLink
- **File:** `database\migrations\0001_01_01_000000_create_users_table.php` (hanya blok `Schema::create('users', ...)`)
- **Diberi batas panjang:** `name` (100), `email` (100), mengikuti dump SQL.
- **Kolom baru dari dump:** `no_telepon`, `latitude`, `longitude`, `izin_lokasi`, `izin_notifikasi`, `tampilkan_pin`, `foto_profil_path`, `push_subscription`.
- **Tambalan baru (tidak ada di dump):** `role` enum `user`/`admin`, default `user`, untuk fitur admin.
- **Tidak diubah:** `id`, `email_verified_at`, `password`, `rememberToken`, `timestamps`, serta blok `password_reset_tokens` dan `sessions` (bawaan sistem login Laravel).
- **Kenapa file lama diubah, bukan membuat migration baru:** proyek belum dipakai sungguhan, jadi skema awal boleh dirapikan langsung. Konsekuensinya, database yang sudah telanjur dimigrasi (termasuk volume `db_core_data` di Docker) perlu di-reset dengan `migrate:fresh`.
- **Pekerjaan lanjutan:** `UserFactory` belum mengisi `no_telepon` (dikerjakan di Tahap 2, seeder), dan `#[Fillable]` di `app\Models\User.php` belum memuat kolom baru (dikerjakan di Tahap 3, model).

### 21.55 - Menjalankan migration pertama di database lokal
- **Perintah:** `php artisan migrate`, lalu `php artisan migrate:status`
- **Hasil:** tabel `migrations` dibuat, lalu 4 migration berjalan di batch 1: `users` (versi CareLink), `cache`, `jobs`, dan `personal_access_tokens` (token login Sanctum).
- **Penjelasan:** tabel `migrations` adalah "buku absen" Laravel yang mencatat migration mana saja yang sudah dijalankan, sehingga `migrate` berikutnya hanya menjalankan file yang baru. "Batch" adalah nomor rombongan, dan `migrate:rollback` membatalkan satu rombongan terakhir.

### 21.59 - Migration `kategori_darurat`
- **Perintah:** `php artisan make:migration create_kategori_darurat_table`, lalu `php artisan migrate` (batch 2)
- **File baru:** `database\migrations\2026_12_10_145630_create_kategori_darurat_table.php`
- **Isi:** `id`, `nama_kategori` varchar(80) unik, `ikon` varchar(100) nullable, `deskripsi` text nullable, `timestamps`.
- **Penjelasan:** tabel ini dibuat lebih dulu karena merupakan tabel induk yang tidak bergantung pada tabel lain. `permintaan_bantuan` nanti memakai foreign key ke tabel ini. `down()` menghapus tabel sebagai "tombol undo".

### 22.04 - Migration `profil_kesehatan` (tabel pertama dengan foreign key)
- **Perintah:** `php artisan make:migration create_profil_kesehatan_table`, lalu `php artisan migrate` (batch 3)
- **File baru:** `database\migrations\2026_12_10_150336_create_profil_kesehatan_table.php`
- **Isi:**

  | Kolom | Tipe | Keterangan |
  |---|---|---|
  | `id` | bigint unsigned auto | primary key |
  | `user_id` | bigint unsigned, unik | FK ke `users.id`, `ON DELETE RESTRICT ON UPDATE CASCADE` |
  | `golongan_darah` | varchar(5) nullable | |
  | `alergi`, `riwayat_penyakit`, `obat_rutin`, `catatan_medis` | text nullable | |
  | `dokumen_medis_path` | varchar(255) nullable | |
  | `bagikan_golongan_darah`, `bagikan_alergi` | boolean default `true` | otomatis dibagikan ke penolong |
  | `bagikan_riwayat_penyakit`, `bagikan_obat_rutin`, `bagikan_dokumen_medis` | boolean default `false` | data sensitif, disembunyikan sampai user mengizinkan |
  | `created_at`, `updated_at` | timestamps | |

- **Penjelasan foreign key:** baris `foreignId('user_id')->unique()->constrained()->restrictOnDelete()->cascadeOnUpdate()` membuat kolom bertipe sama dengan `users.id`, membatasi satu profil per user, lalu memasang aturan FK ke tabel `users`. Database menolak profil untuk user yang tidak ada, dan menolak penghapusan user yang masih punya profil.
- **Kenapa default `bagikan_*` berbeda:** keputusan privasi tim. Golongan darah dan alergi paling dibutuhkan penolong di lapangan, sedangkan riwayat penyakit, obat, dan dokumen medis lebih sensitif.
- **Verifikasi:** `SHOW CREATE TABLE profil_kesehatan` menunjukkan `UNIQUE KEY profil_kesehatan_user_id_unique` dan `CONSTRAINT profil_kesehatan_user_id_foreign ... ON DELETE RESTRICT ON UPDATE CASCADE`, sesuai dump.

### 22.07 - Migration `kontak_darurat`, `permintaan_bantuan`, `respon_penolong`
- **Perintah:** `php artisan make:migration` tiga kali, berurutan dengan jeda 1 detik supaya cap waktunya berurutan sesuai ketergantungan: `kontak_darurat` → `permintaan_bantuan` → `respon_penolong`
- **File baru:**
  - `database\migrations\2026_12_10_150612_create_kontak_darurat_table.php`
  - `database\migrations\2026_12_10_150614_create_permintaan_bantuan_table.php`
  - `database\migrations\2026_12_10_150616_create_respon_penolong_table.php`
- **`kontak_darurat`:** `user_id` FK ke `users` (tanpa unique, satu user boleh punya banyak kontak), `nama_kontak` varchar(100), `hubungan` varchar(50), `nomor_telepon` varchar(20), `bagikan_saat_darurat` boolean default `true`, `timestamps`.
- **`permintaan_bantuan` (inti fitur SOS):**
  - `user_id` FK ke `users` (pemohon); `kategori_id` FK ke `kategori_darurat`. Nama tabel ditulis eksplisit, karena dari `kategori_id` Laravel akan menebak `kategoris`.
  - `latitude` decimal(10,8) dan `longitude` decimal(11,8), wajib diisi; `catatan_singkat` text nullable.
  - `status` enum `diminta`/`penolong_menuju`/`selesai`/`dibatalkan`, default `diminta`.
  - `waktu_mulai` timestamp default `CURRENT_TIMESTAMP` (`useCurrent()`); `waktu_selesai` timestamp nullable; `timestamps`.
  - **Index:** `status` dan gabungan `(latitude, longitude)` untuk mempercepat pencarian permintaan aktif terdekat (target ≤3 detik).
  - **Tambalan dari dump:** dump tidak mencantumkan `ENGINE` dan `AUTO_INCREMENT` untuk tabel ini. Migration otomatis menghasilkan `ENGINE=InnoDB` dan `id` AUTO_INCREMENT.
- **`respon_penolong`:** `permintaan_id` FK ke `permintaan_bantuan`, `penolong_id` FK ke `users` (nama tabel ditulis eksplisit, karena Laravel akan menebak `penolongs`), `latitude_penolong` decimal(10,8), `longitude_penolong` decimal(11,8), `status_respon` enum `menuju`/`tiba`/`selesai` default `menuju`, `timestamps`.
  - **Unique gabungan** `(permintaan_id, penolong_id)`: satu penolong tidak bisa merespons permintaan yang sama dua kali.
- **Semua FK:** `ON DELETE RESTRICT ON UPDATE CASCADE`, sama dengan dump.

### 22.07 - Uji total dengan `migrate:fresh`
- **Perintah:** `php artisan migrate:fresh`, lalu `php artisan migrate:status`
- **Hasil:** semua tabel di `carelink_core_dev` dihapus, lalu 9 migration berjalan berurutan tanpa error, semuanya di batch `[1] Ran`. Database berisi 6 tabel CareLink (`users`, `kategori_darurat`, `profil_kesehatan`, `kontak_darurat`, `permintaan_bantuan`, `respon_penolong`) ditambah tabel bawaan Laravel (`cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs`, `migrations`, `password_reset_tokens`, `personal_access_tokens`, `sessions`).
- **Verifikasi:** `SHOW CREATE TABLE` untuk ketiga tabel baru menunjukkan semua FK, index `status`, index `(latitude, longitude)`, dan unique `(permintaan_id, penolong_id)` sudah terbentuk.
- **Penjelasan:** `migrate:fresh` membuktikan bahwa urutan migration sudah benar dan bisa membangun database dari nol, persis seperti yang akan terjadi di Docker dan di laptop anggota tim lain. Perintah ini menghapus semua data, jadi hanya aman dipakai di database pengembangan.
- **Status:** Tahap 1 (migration) selesai. Berikutnya Tahap 2: seeder.

### 22.14 - Tahap 2: Seeder data awal
- **Perintah:** `php artisan make:seeder KategoriDaruratSeeder`, `php artisan make:seeder DemoSeeder`
- **Sumber data demo:** dump `CareLink.sql` (bagian `carelink_core`).

**`database\factories\UserFactory.php`**
- Menambah `'no_telepon' => fake()->numerify('08##########')`. Tanpa baris ini, setiap user dari factory (dipakai test) ditolak MySQL, karena `no_telepon` wajib diisi.

**`database\seeders\KategoriDaruratSeeder.php` (data wajib, juga di production)**
- 7 kategori: Pingsan, Sesak Napas, Kecelakaan, Kejang, Pendarahan, Luka Bakar, Lainnya, lengkap dengan ikon dan deskripsi dari dump.
- Memakai `updateOrInsert` berdasarkan `nama_kategori`, sehingga aman dijalankan berkali-kali tanpa error duplikat.

**`database\seeders\DemoSeeder.php` (hanya lokal dan demo)**
- Urutan insert mengikuti FK: `users` (7) → `profil_kesehatan` (5) → `kontak_darurat` (5) → `permintaan_bantuan` (6) → `respon_penolong` (8). `id` ditulis eksplisit supaya `user_id` dan `permintaan_id` menunjuk ke baris yang benar.
- **Password:** semua akun memakai `Hash::make('password123')`. Nilai `hash_1`, `hash_2`, dst. di dump bukan hash bcrypt yang sah, sehingga tidak akan pernah cocok saat login.
- **User 1-6** diambil dari dump, termasuk `foto_profil_path` dan `push_subscription`. **User 7** `Admin CareLink` (`admin@carelink.id`, role `admin`) adalah tambahan baru untuk fitur admin.
- **Tambalan teknis:** baris user dibuat lewat fungsi pembantu `$user(...)` yang mengisi nilai default, sehingga ketujuh baris punya kolom yang sama. Insert banyak baris sekaligus mengambil daftar kolom dari baris pertama, jadi baris admin yang kolomnya lebih sedikit akan masuk ke kolom yang salah.
- `waktu_mulai` dan `waktu_selesai` di `permintaan_bantuan` memakai nilai asli dump. `created_at` dan `updated_at` memakai waktu saat seeder dijalankan.

**`database\seeders\DatabaseSeeder.php`**
- Menghapus `use App\Models\User;` dan blok `User::factory()` bawaan ("Test User").
- `run()` sekarang selalu memanggil `KategoriDaruratSeeder`, dan memanggil `DemoSeeder` hanya di environment `local` atau `testing`.

**Uji (`php artisan migrate:fresh --seed`)**
- Jumlah baris: users 7, kategori_darurat 7, profil_kesehatan 5, kontak_darurat 5, permintaan_bantuan 6, respon_penolong 8.
- Password semua user berawalan `$2y$12$` (hash bcrypt yang sah). `Hash::check('password123', ...)` untuk akun admin hasilnya cocok.
- `id` kategori sama dengan dump (1 Pingsan, 2 Sesak Napas, 3 Kecelakaan, 6 Luka Bakar), sehingga `kategori_id` di permintaan menunjuk ke kategori yang benar.
- `db:seed --class=KategoriDaruratSeeder` dijalankan ulang: jumlah kategori tetap 7 (idempoten).
- `User::factory()->make()` menghasilkan `no_telepon` acak berformat `08##########`.
- **Status:** Tahap 2 selesai. Berikutnya Tahap 3: model dan endpoint login. Akun demo: email dari dump (mis. `hanafi@carelink.id`) atau `admin@carelink.id`, password `password123`.

### 22.19 - Tahap 3a: Model `User` dan endpoint autentikasi
- **Kontrak dengan frontend:** `Login.jsx` dan `Register.jsx` memanggil `POST /api/login` dan `POST /api/register`, lalu menerima balasan `{ token, user }`. Token dikirim lewat header `Authorization: Bearer ...`.

**`app\Models\User.php`**
- `#[Fillable]` ditambah `no_telepon`, `latitude`, `longitude`, `izin_lokasi`, `izin_notifikasi`, `tampilkan_pin`, `foto_profil_path`, `push_subscription`. **`role` sengaja tidak dimasukkan**, untuk mencegah *mass assignment* (orang mendaftar sambil mengirim `"role": "admin"`).
- `#[Hidden]` ditambah `push_subscription`, karena isinya alamat notifikasi pribadi perangkat.
- `casts()` ditambah `izin_lokasi`, `izin_notifikasi`, `tampilkan_pin` (boolean) dan `latitude`, `longitude` (float), supaya JSON berisi `true`/`false` dan angka, bukan `1`/`0` dan string.
- Docblock `@property` dilengkapi dengan kolom-kolom baru.

**`app\Http\Controllers\Api\AuthController.php`** (baru, `php artisan make:controller Api/AuthController`)
- `register`: validasi `name`, `email` (unik), `password` (min. 8), `no_telepon`, lalu `User::create`. Balasan `201 { token, user }`. Password **tidak** di-`Hash::make` manual, karena cast `hashed` sudah menghash otomatis; hash manual akan menghasilkan hash ganda.
- `login`: pesan gagal sengaja sama untuk email tidak terdaftar dan password salah ("Email atau kata sandi salah."), supaya penyerang tidak bisa menebak email mana saja yang terdaftar.
- `logout`: menghapus token yang sedang dipakai (`currentAccessToken()->delete()`).
- `me`: mengembalikan data user pemilik token.

**`routes\api.php`**
- Route bawaan `GET /api/user` dihapus. `GET /api/health` tetap.
- Ditambah `POST /api/register`, `POST /api/login` (`throttle:5,1`, maks. 5 percobaan per menit), serta `POST /api/logout` dan `GET /api/me` di dalam grup `auth:sanctum`.

**Uji (`php artisan serve` + `Invoke-RestMethod`/`curl`)**

| Uji | Hasil |
|---|---|
| Login `aufaa@carelink.id` / `password123` | 200, token `1\|...`, data user tanpa `password` dan `push_subscription`, boolean berupa `true`/`false` |
| `GET /api/me` dengan token | 200, data Aufaa |
| Password salah / email tidak terdaftar | 422, pesan sama: "Email atau kata sandi salah." |
| `GET /api/me` tanpa token | 401 |
| Register dengan menyusupkan `role=admin` | 201, tetapi di database `role` tetap `user` (mass assignment tertahan) |
| Register: email duplikat, password 3 karakter, tanpa `no_telepon` | 422 dengan 3 pesan error |
| Login dengan akun hasil register | 200 (bukti tidak terjadi hash ganda) |
| Logout, lalu `/me` dengan token lama | 200, lalu 401 |
| Login ke-6 dalam satu menit | 429 Too Many Attempts |

- **Pembersihan:** setelah uji, `php artisan migrate:fresh --seed` (akun uji dan token dihapus, data demo kembali) dan `php artisan cache:clear` (hitungan throttle direset).
- **Catatan untuk frontend (Dzakki):** formulir Register perlu kolom nomor telepon, dan field yang dikirim harus `name`, `email`, `password`, `no_telepon`.
- **Catatan kecil:** objek `user` di balasan register hanya berisi kolom yang dikirim, ditambah `id` dan waktu (belum ada `role` atau `izin_*`). Pesan validasi bawaan Laravel masih berbahasa Inggris.

### 22.24 - Catatan untuk Zenifen (DevOps): `APP_DEBUG` wajib `false` di luar lokal
- Saat `APP_DEBUG=true`, balasan error (misalnya 429 dan 404) memuat *stack trace* berisi path file di server, seperti `E:\CareLink\services\core-service\vendor\...`.
- Di lokal ini tidak masalah, tetapi **untuk demo Expo dan production, `APP_DEBUG` di `E:\CareLink\.env` (root, dibaca Docker) wajib diubah ke `false`**, supaya isi dalam server tidak terlihat oleh orang lain.
- Belum diubah sekarang, karena saat ini masih tahap pengembangan.

### 22.24 - Tahap 3b: Profil kesehatan dan kontak darurat
**`AuthController::register`**
- Ditambah `$user->refresh()` setelah `User::create`, sehingga balasan register memuat `role`, `izin_*`, `tampilkan_pin`, dan kolom lain yang terisi nilai default database. Frontend membutuhkannya untuk menentukan halaman yang ditampilkan.

**Model baru** (`php artisan make:model ...`). Setiap model diberi `protected $table`, karena Laravel akan menebak nama tabel dalam bahasa Inggris (misalnya `profil_kesehatans`).
- `KategoriDarurat`, `PermintaanBantuan`, `ResponPenolong`: baru berisi `$table`, dan akan dilengkapi di Tahap 3c.
- `ProfilKesehatan`:
  - `$fillable` berisi kolom medis dan 5 saklar `bagikan_*`. **`user_id` tidak dimasukkan** (selalu diambil dari token lewat relasi, sehingga orang tidak bisa mengubah profil milik orang lain). **`dokumen_medis_path` juga tidak dimasukkan** (nanti diisi fitur unggah file ke MinIO).
  - Cast boolean untuk kelima saklar, dan relasi `user()` (`belongsTo`).
  - `dataUntukPenolong()`: saringan privasi yang hanya meloloskan kolom yang saklarnya menyala. `catatan_medis` tidak punya saklar, jadi tidak pernah dikirim ke penolong.
- `KontakDarurat`: `$fillable` (`nama_kontak`, `hubungan`, `nomor_telepon`, `bagikan_saat_darurat`), cast boolean, dan relasi `user()`.
- `User`: ditambah relasi `profilKesehatan()` (`hasOne`) dan `kontakDarurat()` (`hasMany`).

**Controller baru**
- `Api\ProfilKesehatanController`: `show` (profil milik pemegang token) dan `update` (validasi, lalu `profilKesehatan()->updateOrCreate([], $data)`). Satu endpoint `PUT` sudah cukup untuk membuat profil baru maupun memperbarui profil yang ada.
- `Api\KontakDaruratController`: `index`, `store` (201), `update`, `destroy` (204). Semua pencarian lewat `$request->user()->kontakDarurat()->findOrFail($id)`, sehingga kontak milik orang lain menghasilkan 404, seolah-olah tidak ada.

**`routes\api.php`** (di dalam grup `auth:sanctum`)
- `GET` dan `PUT /api/profil-kesehatan`.
- `Route::apiResource('kontak-darurat', ...)->except('show')`, menghasilkan `GET`/`POST /api/kontak-darurat` serta `PUT|PATCH`/`DELETE /api/kontak-darurat/{id}`.

**Uji saringan privasi** (`tinker`, `dataUntukPenolong()`), cocok dengan saklar di dump:

| Profil | Yang lolos ke penolong |
|---|---|
| 1 Hanafi | golongan_darah, alergi, riwayat_penyakit, obat_rutin |
| 2 Aufaa | golongan_darah |
| 3 Zenifen | golongan_darah, alergi, riwayat_penyakit, dokumen_medis_path |
| 4 Dzakki | golongan_darah, alergi, obat_rutin (tanpa riwayat_penyakit dan catatan_medis) |
| 5 Tahta | golongan_darah, riwayat_penyakit |

**Uji API** (login sebagai Aufaa, kecuali disebut lain)

| Uji | Hasil |
|---|---|
| `GET /profil-kesehatan` | 200, golongan darah A, saklar berupa `true`/`false` |
| `PUT {"bagikan_alergi": true}`, lalu `GET` | 200, hanya `bagikan_alergi` yang berubah |
| `PUT` dengan nilai tidak valid (`bagikan_alergi: "abc"`, golongan darah 7 karakter) | 422 |
| `PUT` sambil menyusupkan `user_id: 5` | 200, tetapi yang berubah tetap profil Aufaa (`user_id` 2). Profil Tahta tidak tersentuh |
| `GET /kontak-darurat` | 200, hanya kontak milik Aufaa (Ibu Sari) |
| `PUT` dan `DELETE /kontak-darurat/1` (milik Hanafi) | 404 untuk keduanya. Di database, kontak Hanafi tetap utuh |
| `POST /kontak-darurat` sambil menyusupkan `user_id: 1` | 201, tetapi kontak tercatat milik Aufaa (`user_id` 2) |
| `PUT` kontak baru, lalu `DELETE` | 200, lalu 204 |
| `POST /kontak-darurat` tanpa `hubungan` dan `nomor_telepon` | 422 |
| `GET /kontak-darurat` tanpa token | 401 |
| `GET /profil-kesehatan` sebagai Fajar (belum punya profil) | 200 dengan isi `{}` |
| `PUT /profil-kesehatan` sebagai Fajar | 200, profil baru dibuat dengan saklar default |
| Register | 201, objek `user` kini memuat `role`, `izin_*`, `tampilkan_pin` |

- **Pembersihan:** `php artisan migrate:fresh --seed` dan `php artisan cache:clear`.
- **Catatan untuk frontend:** user yang belum punya profil kesehatan menerima `{}` (objek kosong), bukan `null`.
- **Catatan kecil:** pesan 404 berbunyi "No query results for model [App\Models\KontakDarurat] 1". Pesan ini sama untuk kontak yang tidak ada maupun milik orang lain, jadi tidak membocorkan keberadaan data, tetapi menyebut nama class internal. Bisa dirapikan di Tahap 4 bersama pesan bahasa Indonesia.

### 22.30 - Tahap 3c: Tombol SOS, respon penolong, dan profil korban
**Alur status (hanya boleh maju)**
- Permintaan: `diminta` → `penolong_menuju` → `selesai`. Dari dua status aktif, permintaan juga boleh berpindah ke `dibatalkan`.
- Respon: `menuju` → `tiba` → `selesai`.

**Model**
- `KategoriDarurat`: `$fillable` berisi `nama_kategori`, `ikon`, `deskripsi`.
- `PermintaanBantuan`: `$fillable` berisi `kategori_id`, `latitude`, `longitude`, `catatan_singkat` (**tanpa `user_id` dan `status`**, karena keduanya diisi server). Cast `latitude`/`longitude` ke float dan `waktu_mulai`/`waktu_selesai` ke datetime. Relasi `user()`, `kategori()` (FK `kategori_id`), `respon()` (FK `permintaan_id`). Konstanta `STATUS_AKTIF` dan method `masihAktif()`.
- `ResponPenolong`: `$fillable` berisi `latitude_penolong`, `longitude_penolong`, ditambah cast float. Relasi `permintaan()` (FK `permintaan_id`) dan `penolong()` (FK `penolong_id`). Konstanta `URUTAN` (`menuju` 0, `tiba` 1, `selesai` 2).
- Nama kolom FK ditulis eksplisit di relasi, karena dari nama method Laravel akan menebak kolom seperti `kategori_darurat_id`.

**Controller baru:** `Api\KategoriDaruratController`, `Api\PermintaanBantuanController`, `Api\ResponPenolongController`

| Endpoint | Siapa | Aturan di kode |
|---|---|---|
| `GET /api/kategori-darurat` | publik | urut berdasarkan `id` |
| `POST /api/permintaan` | user login | validasi `kategori_id` (exists), `latitude` (-90..90), `longitude` (-180..180), `catatan_singkat` (maks. 500). Masih punya permintaan aktif → 409. Sukses → 201 |
| `GET /api/permintaan/sekitar?lat=&lng=&radius=` | user login | hanya status aktif, bukan milik sendiri, radius default 5000 m (maks. 20000), urut dari yang terdekat, maks. 50 hasil. Nama, telepon, dan catatan korban tidak ikut dikirim |
| `GET /api/permintaan/{id}` | pemilik atau penolongnya | menyertakan kategori dan respon beserta nama penolong; selain itu 403 |
| `POST /api/permintaan/{id}/batal` | pemilik | hanya kalau masih aktif (409 kalau tidak); status → `dibatalkan`, `waktu_selesai` diisi |
| `POST /api/permintaan/{id}/selesai` | pemilik | hanya kalau masih aktif; status → `selesai`, `waktu_selesai` diisi, semua respon → `selesai` (dalam satu transaksi) |
| `POST /api/permintaan/{id}/respon` | user login, bukan pemilik | pemilik → 403; tidak aktif → 409; sudah merespons → 409; status `diminta` → `penolong_menuju`; sukses → 201 |
| `PATCH /api/respon/{id}` | penolong pemilik respon | boleh memperbarui lokasi; `status_respon` hanya boleh maju (mundur → 422) |
| `GET /api/permintaan/{id}/profil-korban` | penolong yang sudah merespons, dan permintaan masih aktif | `nama`, `profil` = `dataUntukPenolong()`, `kontak_darurat` yang `bagikan_saat_darurat = true` saja; selain itu 403 |

- **Pencarian terdekat:** disaring dulu dengan *bounding box* (`Δlat = r / 111320`, `Δlng = r / (111320 · cos lat)`), memakai index `(latitude, longitude)`. Setelah itu jarak dihitung dengan rumus cosinus sferis (`R = 6.371.000 m`), dengan `LEAST(1, ...)` supaya `ACOS` tidak menghasilkan NULL saat dua titik berimpit. Nilai dari user dikirim lewat tanda `?` (mencegah SQL injection).
- **Tambahan yang tidak ada di panduan:**
  - `POST /permintaan/{id}/respon` memakai transaksi dengan `lockForUpdate()` pada baris permintaan, supaya dua penolong yang menekan bersamaan tidak sama-sama membaca status lama. Unique `(permintaan_id, penolong_id)` di database tetap menjadi pengaman terakhir.
  - Parameter `{id}` dibatasi angka (`whereNumber`), dan route `/permintaan/sekitar` ditulis sebelum `/permintaan/{id}`.
  - `status_respon` divalidasi dengan `Rule::in` (hanya `menuju`, `tiba`, `selesai`).

**Bug zona waktu yang ditemukan dan diperbaiki**
- **Gejala:** `waktu_mulai` tercatat 22.29, sedangkan `waktu_selesai` 15.29, sehingga bantuan seolah selesai 7 jam sebelum dimulai.
- **Penyebab:** `waktu_mulai` diisi default `CURRENT_TIMESTAMP` oleh MySQL Laragon, yang memakai jam Windows (`SE Asia Standard Time`, WIB). Sementara itu Laravel (`config/app.php` → `timezone = UTC`) menulis `waktu_selesai` dan `created_at` dalam UTC. MySQL di Docker memakai UTC, jadi bug ini hanya muncul di Laragon.
- **Perbaikan:** `config\database.php`, koneksi `mysql`, ditambah `'timezone' => '+00:00'`. Laravel kini mengatur zona waktu setiap sesi MySQL ke UTC, sehingga hasilnya sama di semua laptop dan di Docker.
- **Verifikasi:** `NOW()` di MySQL sama dengan `now()` di Laravel (15.30.14), dan permintaan baru menghasilkan `waktu_mulai` sama dengan `created_at`.

**Uji (`php artisan serve` + skrip PowerShell; data demo)**

| # | Skenario | Hasil |
|---|---|---|
| 0 | `GET /kategori-darurat` tanpa token | 200, 7 kategori |
| 1 | Hanafi SOS lagi (permintaan id 6 masih aktif) | 409 |
| 2 | Tahta SOS kategori 2 | 201, status `diminta` (id 7) |
| 2b | SOS dengan `kategori_id` 99 dan latitude -100 | 422 |
| 3 | Aufaa `GET /permintaan/sekitar` | 200, urutan id 6 (55 m), 3 (133 m), **7 Tahta (275 m)**, 4 (280 m). Permintaan milik Aufaa tidak ikut. Nama, telepon, dan catatan korban tidak ada |
| 3b/3c | radius 100 m / radius 50000 | 200 hanya id 6 / 422 |
| 4 | Aufaa `profil-korban` sebelum merespons | 403 |
| 4b | Fajar (orang luar) `GET /permintaan/7` | 403 |
| 4c | Tahta merespons permintaannya sendiri | 403 |
| 5 | Aufaa merespons | 201, status permintaan → `penolong_menuju` |
| 5c | Aufaa merespons lagi | 409 |
| 6 | Aufaa `profil-korban` | 200: nama Tahta, `golongan_darah` O dan `riwayat_penyakit` saja (sesuai saklar), kontak Pak Hendra |
| 7 | Aufaa `PATCH` status `tiba` dan lokasi baru | 200 |
| 7b | Aufaa `PATCH` status `menuju` (mundur) | 422 "Status tidak boleh mundur dari tiba ke menuju." |
| 7c/7d | Fajar `PATCH` respon Aufaa / Aufaa membatalkan permintaan Tahta | 403 / 403 |
| 8 | Tahta `selesai` | 200, `waktu_selesai` terisi, respon Aufaa ikut `selesai` |
| 8b | Aufaa `profil-korban` setelah selesai | 403 (akses data medis tertutup) |
| 8c/8d | `selesai` lagi / respon baru ke permintaan yang sudah selesai | 409 / 409 |
| 9 | Tahta SOS baru, lalu `batal`, lalu `batal` lagi | 201, 200 (`dibatalkan`), 409 |
| 10 | `GET /permintaan/abc` | 404 |

- **Pembersihan:** `php artisan migrate:fresh --seed` (kembali 6 permintaan dan 8 respon) dan `php artisan cache:clear`.
- **Catatan untuk dipertimbangkan:**
  - Penolong masih bisa `PATCH` lokasi dan status responnya setelah permintaan selesai atau dibatalkan. Panduan tidak mengatur hal ini. Kalau perlu, tambahkan pengecekan `masihAktif()` di `ResponPenolongController::update`.
  - Saat permintaan dibatalkan, status respon yang sudah ada tidak ikut diubah (berbeda dengan `selesai`).

### 22.37 - Tindak lanjut Tahap 3c (keputusan tim)
- **`PATCH /api/respon/{id}`:** ditambah pengecekan `masihAktif()`. Kalau permintaan sudah selesai atau dibatalkan, balasannya 409 "Permintaan ini sudah tidak aktif.", karena lokasi penolong tidak relevan lagi dan tidak boleh terus dikirim.
- **`POST /api/permintaan/{id}/batal`:** semua respon ikut diubah menjadi `selesai` (dalam satu transaksi), sama seperti alur `selesai`. Enum respon tidak punya nilai `dibatalkan`, dan arti "dibatalkan korban" sudah tercatat di `permintaan_bantuan.status`. Yang penting, penolong tidak terjebak di status `menuju`.

### 22.37 - Tahap 4a: Event realtime ke Reverb
- **Kontrak dengan frontend:** `frontend/src/services/echo.js` mendengarkan channel `darurat` dengan event `.permintaan.dibuat`.

**Event baru** (`php artisan make:event ...`). Semuanya `implements ShouldBroadcastNow`, sehingga langsung dikirim tanpa queue, karena docker-compose tidak punya kontainer queue worker. Semuanya juga menulis `broadcastWith()` secara eksplisit, supaya seluruh isi model tidak ikut terkirim.

| Event | Channel | `broadcastAs()` | Isi |
|---|---|---|---|
| `PermintaanDibuat` | `darurat` (publik) | `permintaan.dibuat` | `id`, `kategori` (`nama`, `ikon`), `latitude`, `longitude`, `status`, `waktu_mulai`. Tanpa `user_id`, nama, telepon, dan catatan |
| `StatusPermintaanBerubah` | `darurat` dan `private-permintaan.{id}` | `permintaan.status` | `id`, `status`, `waktu_selesai` |
| `ResponPenolongDiperbarui` | `private-permintaan.{id}` | `respon.diperbarui` | `id`, `penolong` (`id`, `nama`), `latitude_penolong`, `longitude_penolong`, `status_respon` |

- Data relasi (kategori, nama penolong) diambil di event dengan query terpisah (`->kategori()->first()`), **bukan** `load()`. Pada percobaan pertama, `load()` ikut mengubah model milik controller, sehingga balasan API tiba-tiba memuat objek `penolong` dan `permintaan` (termasuk `catatan_singkat`).

**`routes\channels.php`**
- Channel privat `permintaan.{id}`: hanya korban (`user_id`) dan penolong yang sudah merespons. Aturannya sama dengan `GET /api/permintaan/{id}`.

**`app\Support\Siaran.php` (baru): "sekring" siaran**
- `Siaran::kirim($event)` membungkus `broadcast()` dengan `rescue(..., report: true)`. Kalau Reverb mati, error dicatat di log dan request tetap berhasil. Kemampuan meminta bantuan lebih penting daripada notifikasi realtime.
- **Penting:** di dalam `rescue` sengaja dipakai `function () { broadcast($event); }` tanpa `return`, **bukan** `fn () => broadcast(...)`. `broadcast()` mengembalikan `PendingBroadcast`, yang baru benar-benar mengirim saat objeknya dihancurkan. Dengan `fn () =>`, objek itu dikembalikan keluar dari `rescue`, sehingga pengiriman dan error-nya terjadi **di luar** sekring. Ini sudah dibuktikan lewat tinker saat Reverb mati: versi `fn () =>` → `BroadcastException` lolos; `Siaran::kirim` → aman.

**Titik pengiriman** (selalu setelah transaksi database selesai)
- `PermintaanBantuanController::store` → `PermintaanDibuat`.
- `batal` dan `selesai` → `StatusPermintaanBerubah`.
- `ResponPenolongController::store` → `StatusPermintaanBerubah` (hanya kalau status berubah dari `diminta` ke `penolong_menuju`), lalu `ResponPenolongDiperbarui`. Keduanya dikirim di luar blok transaksi `lockForUpdate`.
- `ResponPenolongController::update` → `ResponPenolongDiperbarui`.

**Uji 1: isi event** (`BROADCAST_CONNECTION=log`, isi dibaca dari `storage\logs\laravel.log`)
- Skenario A (SOS Tahta → respon Aufaa → `tiba` → `selesai`): 5 event, yaitu `permintaan.dibuat`, `permintaan.status` (`penolong_menuju`), `respon.diperbarui` (`menuju`), `respon.diperbarui` (`tiba`), `permintaan.status` (`selesai`). `PATCH` setelah selesai → 409.
- Skenario B (SOS → respon Fajar → `batal`): 4 event. Respon Fajar berubah menjadi `selesai`.
- Isi `permintaan.dibuat` diperiksa utuh: tidak ada `user_id`, nama "Tahta", nomor telepon, maupun `catatan_singkat` (sengaja diisi "RAHASIA-catatan" saat uji).
- Laravel menambahkan field `socket: null` ke setiap event (dipakai fitur `toOthers()`).

**Uji 2: sekring** (simulasi `docker stop realtime-geo-service`)
- `.env` diubah sementara: `BROADCAST_CONNECTION=reverb`, `REVERB_HOST=127.0.0.1`, `REVERB_PORT=8089`. Panduan menyarankan port 8080, tetapi di laptop ini port 8080 sedang dipakai Docker (`wslrelay`, api-gateway), jadi dipakai port 8089 yang dipastikan kosong.
- Hasil: SOS → **201**, jumlah permintaan di database bertambah (8 → 9), dan log berisi `local.ERROR: Pusher error: cURL error 7: Failed to connect to 127.0.0.1:8089`.
- `.env` dikembalikan ke `BROADCAST_CONNECTION=log`, `REVERB_HOST=realtime-geo-service`, `REVERB_PORT=8080`, lalu `php artisan config:clear`.

**Uji 3: izin channel** (tinker, memanggil callback `permintaan.{id}`)

| Permintaan | User | Hasil |
|---|---|---|
| 3 | Zenifen (korban) | true |
| 3 | Aufaa, Tahta (penolong) | true |
| 3 | Fajar (orang luar) | false |
| 4 | Dzakki (korban) | true |
| 4 | Hanafi (orang luar) | false |
| 999 (tidak ada) | Hanafi | false |

- **Pembersihan:** `php artisan migrate:fresh --seed` dan `php artisan cache:clear`.

### 22.41 - Tahap 4b: Pesan bahasa Indonesia, format error seragam, dokumentasi API
**Pesan validasi bahasa Indonesia**
- **`lang\id\validation.php` (baru):** terjemahan untuk aturan yang dipakai CareLink: `required`, `string`, `email`, `unique`, `exists`, `boolean`, `numeric`, `integer`, `between`, `min`, `max` (varian `numeric` dan `string`), dan `in`. Ditambah array `attributes` supaya nama kolom terbaca manusiawi (mis. `no_telepon` → "nomor telepon", `kategori_id` → "kategori darurat", `password` → "kata sandi"). Pesan memakai `:Attribute` supaya nama kolom diawali huruf kapital.
  - `integer` ditambahkan di luar daftar panduan, karena dipakai oleh `kategori_id` dan `radius`.
- **`lang\id.json` (baru):** terjemahan ringkasan "(and :count more error[s])" → "(dan :count kesalahan lainnya)" di kunci `message`.
- **`config\app.php`:** default `'locale' => env('APP_LOCALE', 'id')`. `.env` lokal sudah berisi `APP_LOCALE=id`, tetapi `docker-compose.yml` tidak mengirim `APP_LOCALE`, sehingga tanpa perubahan ini Docker akan kembali memakai bahasa Inggris. Folder `lang/` tidak dikecualikan di `.dockerignore`, jadi ikut masuk ke image.
- Sengaja tidak memakai paket terjemahan dari Composer, supaya `composer.lock` tidak berubah.

**Format error seragam (`bootstrap\app.php`, di dalam `withExceptions`).** Semua error API berbentuk `{"message": "..."}`, ditambah `errors` khusus untuk 422.

| Kode | Pesan |
|---|---|
| 404 (`NotFoundHttpException`, termasuk model tidak ditemukan dan route tidak ada) | "Data tidak ditemukan." Nama class internal tidak lagi terlihat. Pesan dari `abort(404, '...')` tetap dipertahankan |
| 401 (`AuthenticationException`) | "Silakan masuk terlebih dahulu." |
| 429 (`ThrottleRequestsException`) | "Terlalu banyak percobaan. Coba lagi dalam :detik detik." (dari header `Retry-After`, yang juga tetap dikirim) |
| 403, 409, dan error HTTP lain (`HttpExceptionInterface`) | pesan dari `abort()` dipertahankan; 405 → "Metode tidak didukung untuk alamat ini." |

- **Tambahan di luar panduan (403/409):** rekaman uji menunjukkan balasan 403 dan 409 masih memuat `exception`, `file`, dan `trace` (path server), karena `APP_DEBUG=true`. `docker-compose.yml` juga memakai `APP_DEBUG: ${APP_DEBUG:-true}` sebagai default. Render untuk `HttpExceptionInterface` ditambahkan (didaftarkan paling akhir), sehingga pesannya tetap sama tetapi trace tidak ikut terkirim. Rekomendasi `APP_DEBUG=false` untuk Zenifen (entri 22.24) tetap berlaku, karena error 500 masih menampilkan trace saat debug menyala.

**`ProfilKesehatanController@show`**
- Kalau user belum punya profil: **404** "Profil kesehatan belum diisi." (sebelumnya `{}`). Frontend kini bisa membedakan "belum ada" dari "kosong".

**`docs\API.md` (baru): dokumentasi API untuk Dzakki**
- Isi: base URL (gateway dan `php artisan serve`), header wajib, format error dan arti setiap kode status, tabel ringkas 21 endpoint, detail per endpoint (field, contoh body, contoh balasan, kode status), alur status SOS, realtime (channel, event berawalan titik, contoh payload, aturan izin channel privat, contoh kode Echo), akun demo, dan 8 catatan integrasi.
- Contoh balasan diambil dari rekaman uji sungguhan (skrip yang memanggil semua endpoint), bukan dikarang.

**Uji**

| Uji | Hasil |
|---|---|
| `POST /register` body kosong | 422 "Nama wajib diisi. (dan 3 kesalahan lainnya)"; errors: "Nama wajib diisi.", "Email wajib diisi.", "Kata sandi wajib diisi.", "Nomor telepon wajib diisi." |
| `PUT /kontak-darurat/1` sebagai Aufaa | 404 `{"message":"Data tidak ditemukan."}` tanpa nama class |
| Login salah 6 kali | percobaan 1-5: 422; ke-6: 429 `{"message":"Terlalu banyak percobaan. Coba lagi dalam 59 detik."}`, header `Retry-After: 59`, tanpa trace |
| `GET /profil-kesehatan` sebagai Fajar | 404 "Profil kesehatan belum diisi." |
| `GET /me` tanpa token | 401 "Silakan masuk terlebih dahulu." |
| `GET /api/tidak-ada` | 404 "Data tidak ditemukan." |
| `GET /permintaan/999` | 404 "Data tidak ditemukan." |
| SOS ganda (Hanafi) | 409 `{"message":"Anda masih memiliki permintaan bantuan yang aktif."}`, tanpa trace |
| `GET /permintaan/1` sebagai Tahta (orang luar) | 403 `{"message":"Anda tidak berhak melihat permintaan ini."}`, tanpa trace |
| `DELETE /me` | 405 "Metode tidak didukung untuk alamat ini." |
| SOS tidak valid | 422: "Kategori darurat yang dipilih tidak tersedia.", "Latitude harus bernilai antara -90 dan 90.", "Longitude harus berupa angka.", "Catatan singkat tidak boleh lebih dari 500 karakter." |
| PUT profil tidak valid | 422: "Golongan darah tidak boleh lebih dari 5 karakter.", "Izin berbagi alergi harus bernilai benar atau salah." |

- **Pembersihan:** `php artisan migrate:fresh --seed` dan `php artisan cache:clear`.
- **Catatan:** `GET /api/health` di Laragon berstatus `degraded` karena MinIO tidak berjalan (`storage: down`). Ini wajar untuk pengembangan lokal tanpa Docker.

### 22.55 - Tahap 4c: Test otomatis di MySQL, Pint, PHPStan, sinkron Docker
**Database test**
- Database `carelink_core_test` dibuat di MySQL Laragon (utf8mb4). Database ini khusus untuk test, terpisah dari `carelink_core_dev`, sehingga data demo tidak terhapus setiap kali test dijalankan.
- **`phpunit.xml`:** SQLite `:memory:` diganti MySQL (`DB_CONNECTION=mysql`, `127.0.0.1:3306`, `carelink_core_test`, user `root` tanpa kata sandi, `DB_URL` dikosongkan). Alasannya: query `sekitar` memakai fungsi MySQL (`ACOS`, `LEAST`, `RADIANS`) dan `lockForUpdate`, yang tidak bisa diuji dengan benar di SQLite.

**CI (`.github/workflows/tests.yml`, ⚠️ file bersama, Zenifen perlu tahu)**
- Job core-service mendapat blok `services.mysql`: image `mysql:8.0`, `MYSQL_DATABASE: carelink_core_test`, `MYSQL_ALLOW_EMPTY_PASSWORD: "yes"`, port `3306:3306`, health check `mysqladmin ping`. Nilainya cocok dengan `phpunit.xml`, jadi tidak perlu variabel tambahan.
- Nama langkah test diganti menjadi "Tes (Pest, MySQL 8.0)". Job lain tidak diubah.

**6 file test baru (`tests\Feature\`), semuanya memakai `RefreshDatabase` dan seeder kategori**

| File | Isi |
|---|---|
| `AuthTest.php` (10 test) | register dengan role default, 422 berbahasa Indonesia, email ganda, kata sandi tidak di-hash dua kali, login, pesan login salah yang seragam, `/me` 401 dan 200, logout menghapus token, 429 pada percobaan ke-6 |
| `ProfilKesehatanTest.php` (7) | 404 belum diisi, PUT membuat lalu memperbarui, 422, `user_id`/`dokumen_medis_path` yang disusupkan diabaikan, `dataUntukPenolong` dengan 3 dataset saklar |
| `KontakDaruratTest.php` (5) | CRUD, 422, `user_id` disusupkan diabaikan, kontak orang lain 404 dan datanya utuh, 401 |
| `PermintaanBantuanTest.php` (14) | kategori publik, SOS 201, `waktu_mulai` sejalan dengan `created_at` (UTC), 409 SOS ganda, 422, `sekitar` (urutan, radius, tanpa data pribadi), detail 403/404, batal, selesai, alur profil korban, `{id}` bukan angka |
| `ResponPenolongTest.php` (9) | respon sendiri 403, status → `penolong_menuju`, respon ganda 409, permintaan tidak aktif 409, status hanya maju, respon orang lain 403, PATCH setelah selesai/batal 409, balasan tanpa relasi tambahan |
| `RealtimeTest.php` (5) | event terkirim (`Event::fake`), isi `PermintaanDibuat` tanpa data pribadi, jumlah event per aksi, izin channel `permintaan.{id}`, sekring (SOS tetap 201 walau Reverb mati, port 8089) |

- **`tests\Pest.php`:** helper `kategoriId()`, `buatSos()`, `responSos()`.
- **Temuan saat test pertama (24 gagal, semuanya "Kategori darurat yang dipilih tidak tersedia."):** di MySQL, `RefreshDatabase` membungkus setiap test dalam transaksi yang dibatalkan, tetapi `AUTO_INCREMENT` tidak ikut kembali. Kategori di test kedua mendapat id 8-14, di test ketiga 15-21, dan seterusnya. Solusinya: test tidak lagi menulis id langsung, melainkan mencari id lewat nama (`kategoriId('Sesak Napas')`). Id yang pasti tidak ada diganti dari `99` ke `999999`. Aturan untuk test berikutnya: **jangan menulis id angka langsung.**

**Pint dan PHPStan (level 7)**
- Pint merapikan urutan import dan spasi di file test dan model.
- PHPStan awalnya menemukan 47 error. Semuanya diperbaiki dengan tipe yang benar, tanpa `@phpstan-ignore` dan tanpa baseline:
  - Anotasi `@property` di semua model baru (`KategoriDarurat`, `ProfilKesehatan`, `KontakDarurat`, `PermintaanBantuan`, `ResponPenolong`), disesuaikan dengan kolom di migration.
  - Tipe generik relasi, mis. `@return BelongsTo<User, $this>` dan `@return HasMany<ResponPenolong, $this>`, termasuk di `User`.
  - `@return array<string, string>` di `casts()`, `array<string, mixed>` di `broadcastWith()`, `array<string, string|null>` di `dataUntukPenolong()`.
  - Tipe kembalian `JsonResponse` di semua method controller API (`destroy` kontak memakai `Response` karena membalas 204).
  - **Tanggal bertipe `CarbonImmutable`, bukan `Carbon`:** `AppServiceProvider` memakai `Date::use(CarbonImmutable::class)`, jadi `now()` dan kolom bertipe `datetime` sebenarnya berupa `CarbonImmutable`. Anotasi `User` yang lama (`Illuminate\Support\Carbon`) ikut dibetulkan.
  - `PermintaanDibuat`: `waktu_mulai?->` menjadi `waktu_mulai->` karena kolomnya tidak pernah null (`useCurrent()`).
  - `routes\channels.php`: callback `permintaan.{id}` diberi tipe `User $user, string $id`, dan `find((int) $id)`.

**Hasil akhir**

| Perintah | Hasil |
|---|---|
| `php artisan test` | **53 passed (274 assertions)**, sekitar 7 detik |
| `vendor/bin/pint --test` | passed |
| `vendor/bin/phpstan analyse --memory-limit=1G` | **No errors** |

**Sinkron Docker**
- Isi volume `db_core_data` diperiksa dulu: hanya tabel bawaan Laravel dan **0 user**. Tidak ada data yang hilang.
- `docker compose up -d --build core-service realtime-geo-service`: muncul pesan `additional privileges requested: pass "--allow=fs.read=..."` dari builder baru (bake). Dijalankan ulang dengan `COMPOSE_BAKE=false` (builder klasik), dan build berhasil.
- `docker compose exec core-service php artisan migrate:fresh --seed --force`: semua migration dan `KategoriDaruratSeeder` serta `DemoSeeder` berhasil.
- Cek lewat gateway `http://localhost:8080`:
  - `GET /api/health` → 200, `status: ok` (database dan storage ok).
  - Login `admin@carelink.id` → 200 dengan token. Kata sandi salah → 422 "Email atau kata sandi salah."
  - `GET /api/kategori-darurat` → 200, 7 kategori.
- **Catatan untuk Zenifen:** container berjalan dengan `APP_ENV=local` dan debug menyala, sehingga `DemoSeeder` ikut jalan (akun demo berkata sandi `password123`). Untuk demo publik atau produksi, set `APP_ENV=production` dan `APP_DEBUG=false` (lihat juga entri 22.24).
- `carelink_core_dev` tidak tersentuh oleh test karena test kini memakai `carelink_core_test`.

### 23.10 - Laporan QA
- Laporan QA dibuat sebagai dokumen di Claude: https://claude.ai/artifact/KjWpWDxPdyrHJqqskBexKn. Isinya ringkasan hasil, lingkungan uji, metode, hasil per file test, 7 temuan dan perbaikannya, status coverage, serta area yang belum diuji.
- Jumlah test per file diperiksa dengan `php artisan test --list-tests`: Permintaan 14, Auth 10, Respon 9, Profil 7, Kontak 5, Realtime 5, ditambah 2 feature dan 1 unit test bawaan, sehingga totalnya 53.
- **Coverage belum diukur:** `php -m` (PHP 8.5.13) tidak menampilkan PCOV maupun Xdebug. Tidak ada yang dipasang; langkah pemasangan PCOV ditulis di laporan.
- Tidak ada perubahan kode.

### 23.38 - Kontrak API v0.2: permintaan A2 sampai A5
**Konteks:** merge `main` ke `Aufa` sempat dilakukan lalu dibatalkan (`git reset --merge ORIG_HEAD`). Kontrak v0.2 (`docs/API/api-contract.md`) dibaca langsung dari `origin/main` dengan `git show`, tanpa merge ulang. A1 (channel `darurat` privat) dan A6 (nama field event) belum dikerjakan.

| No | Permintaan | Yang diubah |
|---|---|---|
| A2 | `selesai` boleh oleh penolong yang sudah merespons | `PermintaanBantuanController@selesai`: izin = korban **atau** penolong yang merespons. Pesan 403 baru: "Anda tidak terlibat dalam permintaan ini." Pengecekan dipindah ke dalam transaksi dengan `lockForUpdate`, karena korban dan penolong bisa menekan hampir bersamaan; yang kedua mendapat 409 |
| A3 | `no_telepon` korban di profil-korban | `PermintaanBantuanController@profilKorban`: kunci `no_telepon` ditambahkan setelah `nama` |
| A4 | `GET /permintaan/aktif` | Method baru `aktif`: SOS aktif terbaru milik user. Bentuk balasan sama dengan `GET /permintaan/{id}` lewat helper privat `denganDetail()`, yang kini juga dipakai `show`. 404 "Tidak ada permintaan aktif." kalau tidak ada. Route ditulis sebelum `/permintaan/{id}` |
| A5 | `PATCH /me/pengaturan` | `AuthController@pengaturan`: hanya `izin_lokasi`, `izin_notifikasi`, `tampilkan_pin` (`sometimes`, `boolean`); field lain diabaikan. Balasan: objek user terbaru. `lang/id/validation.php` ditambah nama atribut ketiganya |

- **Keputusan A2 (pertanyaan terbuka no. 3 di kontrak):** satu penolong mana pun yang sudah merespons boleh menutup SOS, tidak harus yang berstatus `tiba`. Bisa diperketat kalau tim memutuskan lain.
- **`routes/api.php`:** route `PATCH /me/pengaturan` dan `GET /permintaan/aktif`.
- **`docs/API.md`:** ringkasan endpoint, bagian baru `PATCH /me/pengaturan` dan `GET /permintaan/aktif`, aturan baru `selesai`, dan `no_telepon` di contoh profil-korban.

**Test**
- `PermintaanBantuanTest`: test "selesai" lama diubah (sebelumnya mengharapkan penolong 403; kini orang luar yang 403). Test baru: selesai oleh penolong (A2), dan `aktif` (A4: 404 → 200 dengan detail → penolong tetap 404 → 404 setelah selesai). Test profil-korban kini memeriksa `no_telepon` (A3).
- `AuthTest`: 2 test baru untuk A5 (ubah sebagian, `role`/`name` susupan diabaikan, 422 bukan boolean, 401 tanpa login).

| Perintah | Hasil |
|---|---|
| `php artisan test` | **57 passed (306 assertions)** |
| `vendor/bin/pint --test` | passed |
| `vendor/bin/phpstan analyse --memory-limit=1G` | No errors |

**Uji lewat gateway Docker** (setelah `docker compose up -d --build core-service`): pengaturan Tahta 200; `aktif` 404 → SOS → `aktif` 200 (`diminta`); Aufaa merespons 201; profil-korban berisi `"no_telepon":"0812000005"`; Aufaa menekan selesai 200; Tahta menekan selesai 409. Setelah itu data Docker dikembalikan dengan `migrate:fresh --seed --force`.

### 23.42 - Kontrak API v0.2: permintaan A1 dan A6
| No | Permintaan | Yang diubah |
|---|---|---|
| A1 | Channel `darurat` jadi privat, boleh untuk semua user login | `PermintaanDibuat` dan `StatusPermintaanBerubah`: `new Channel('darurat')` → `new PrivateChannel('darurat')`. `routes/channels.php`: `Broadcast::channel('darurat', fn (User $user) => true)`. Tamu sudah ditolak lebih dulu oleh `auth:sanctum` di `/api/broadcasting/auth` |
| A6 | Nama field event sama dengan REST | `PermintaanDibuat`: `kategori.nama` → `kategori.nama_kategori`. `ResponPenolongDiperbarui`: `penolong.nama` → `penolong.name` |

- **`frontend/src/services/echo.js` (file Dzakki):** hanya contoh di komentar yang diubah, `echo?.channel('darurat')` → `echo?.private('darurat')`, sesuai permintaan A1 di kontrak. Kode Echo tidak perlu diubah karena otorisasi channel privat dengan token Sanctum sudah ada.
- **`docs/API.md`:** tabel channel (`darurat` privat), contoh payload event dengan nama field baru, contoh `echo.private('darurat')`, dan catatan bahwa `.permintaan.dibuat` dikirim ke semua user login tanpa saring jarak.

**Test (`RealtimeTest`)**
- Diubah: nama channel diharapkan `private-darurat`; isi kategori diharapkan `['nama_kategori' => 'Pingsan', 'ikon' => 'ico_pingsan.svg']`.
- Baru: `StatusPermintaanBerubah` dikirim ke `private-darurat` dan `private-permintaan.{id}`; izin channel `darurat` true untuk user login dan `POST /api/broadcasting/auth` 401 untuk tamu; isi `ResponPenolongDiperbarui` berisi `penolong: {id, name}`.

| Perintah | Hasil |
|---|---|
| `php artisan test` | **60 passed (317 assertions)** |
| `vendor/bin/pint --test` | passed |
| `vendor/bin/phpstan analyse --memory-limit=1G` | No errors |

**Uji lewat gateway Docker** (broadcaster `reverb` sungguhan): `POST /api/broadcasting/auth` untuk `private-darurat` tanpa token → 401 "Silakan masuk terlebih dahulu."; dengan token Tahta → 200 `{"auth":"<key>:<tanda tangan>"}`; SOS → 201 tanpa error siaran di log. Data Docker lalu dikembalikan dengan `migrate:fresh --seed --force`.

**Untuk Dzakki:** semua kode frontend yang berlangganan `darurat` harus memakai `echo.private('darurat')` dan baru dijalankan setelah login, lalu membaca `e.kategori.nama_kategori` dan `e.penolong.name`.

---

<!-- Entri berikutnya ditambahkan di bawah ini -->

### 16 Des - Dokumen progres backend
- **File baru `docs/PROGRES_BACKEND.md`:** ringkasan semua yang sudah dikerjakan di core-service untuk laporan dan tim: teknologi, 6 tabel, 22 endpoint per KB, logika status dan radius, privasi, realtime, keamanan, daftar tes, kesesuaian dengan KB/WBS/quality metrics, pekerjaan yang belum, dan catatan untuk tiap anggota tim.
- **Kenapa:** dokumen API (`docs/API.md`) menjelaskan *cara memakai* endpoint, sedangkan dokumen ini menjelaskan *sejauh mana* backend sudah dikerjakan, sehingga bisa langsung dipakai PM untuk laporan dan Milestone 4.
- Tidak ada perubahan kode.

### 16 Des - Tes kata sandi berisi spasi saja (temuan QA TC-EDG-14)
**Konteks:** E2E Playwright Tahta (TC-EDG-14) memeriksa bahwa register dengan nama dan kata sandi berisi spasi saja ditolak. Penyebab gagalnya ada di frontend (`Register.jsx` masih simulasi), tetapi sisi backend ikut diperiksa.

| File | Perubahan |
|---|---|
| `tests/Feature/AuthTest.php` | Tes baru: register dengan `password` berisi 8 spasi harus dibalas **422** dengan error pada field `password` |

- **Sempat dicoba lalu dibatalkan:** aturan `not_regex:/^\s*$/` di `AuthController@register` dan pesan khusus di `lang/id/validation.php`. Tes menunjukkan aturan itu tidak pernah terpakai: Laravel (middleware *TrimStrings*) sudah memangkas spasi sebelum validasi, sehingga kata sandi menjadi kosong dan langsung ditolak `required` dengan pesan "Kata sandi wajib diisi.". Kode dikembalikan seperti semula; hanya tesnya yang dipertahankan untuk mengunci perilaku ini.
- **Pelajaran:** perilaku framework dibuktikan lewat tes, bukan ditebak.
- Hasil tes: lihat `php artisan test` setelah perubahan ini (target 61 passed).

