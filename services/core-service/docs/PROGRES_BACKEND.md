# Progres Backend CareLink (core-service)

> **Penanggung jawab:** Aufaa Rifqii Eka Prahastya (Backend Developer, 25523122)
> **Posisi:** `services/core-service/` di monorepo `CareLinkDevelopment`, branch `Aufa` (PR ke `main` sudah dibuka)
> **Status per:** 16 Desember 2026, akhir Sprint 1 (Milestone 4)
> **Rujukan:** Laporan Tengah Proyek, Blueprint Paket 2, Kontrak API v0.2 (`docs/API/api-contract.md`)

---

## 1. Ringkasan

core-service adalah layanan **REST API utama** CareLink. Isinya akun, profil kesehatan, kontak darurat, permintaan bantuan (SOS), respon penolong, dan siaran realtime. Semua fitur inti Sprint 1 dari sisi backend **sudah selesai dan teruji otomatis**.

| Indikator | Hasil |
|---|---|
| Endpoint REST | 22 endpoint + 1 endpoint otorisasi channel (`/api/broadcasting/auth`) |
| Tabel database | 6 tabel utama di `db-core` |
| Event realtime | 3 event Reverb di 2 channel privat |
| Tes otomatis (Pest) | 61 tes (60 tes lulus pada 14 Des dengan 317 assertion, ditambah 1 tes kata sandi spasi) |
| Kualitas kode | Pint lulus, PHPStan/Larastan level 7 tanpa error |
| Permintaan kontrak API v0.2 | A1 sampai A6 sudah dikerjakan semua |

---

## 2. Teknologi

| Bagian | Teknologi |
|---|---|
| Framework | Laravel 13 (API-only), PHP 8.4+ |
| Autentikasi | Laravel Sanctum (token Bearer) |
| Database | MySQL 8 (`db-core`, database `carelink_core`) |
| Realtime | Laravel Reverb (dijalankan oleh `realtime-geo-service`), event `ShouldBroadcastNow` |
| Pengujian | Pest, database uji `carelink_core_test` |
| Kualitas | Laravel Pint (format), PHPStan + Larastan level 7 (analisis statis) |
| Container | Dockerfile sendiri, berjalan di jaringan `carelink-net` di belakang `api-gateway` (Nginx) |
| CI | GitHub Actions (`.github/workflows/tests.yml`) dengan service MySQL 8.0 |

---

## 3. Database (6 tabel)

Semua foreign key memakai `restrictOnDelete()` dan `cascadeOnUpdate()`, sehingga data darurat tidak bisa terhapus berantai secara tidak sengaja.

| Tabel | Isi utama | Catatan penting |
|---|---|---|
| `users` | nama, email (unik), password (bcrypt), `no_telepon`, `role` (user/admin), `latitude`, `longitude`, `izin_lokasi`, `izin_notifikasi`, `tampilkan_pin`, `foto_profil_path`, `push_subscription` | `role` tidak bisa diisi dari request (mencegah daftar sebagai admin) |
| `kategori_darurat` | `nama_kategori`, `ikon`, `deskripsi` | 7 kategori: Pingsan, Sesak Napas, Kecelakaan, Kejang, Pendarahan, Luka Bakar, Lainnya |
| `profil_kesehatan` | golongan darah, alergi, riwayat penyakit, obat rutin, catatan medis, `dokumen_medis_path`, saklar `bagikan_*` | satu user satu profil (`user_id` unik) |
| `kontak_darurat` | `nama_kontak`, `hubungan`, `nomor_telepon`, `bagikan_saat_darurat` | milik satu user |
| `permintaan_bantuan` | `kategori_id`, `latitude`, `longitude`, `catatan_singkat`, `status`, `waktu_mulai`, `waktu_selesai` | index pada `status` dan `(latitude, longitude)` untuk pencarian radius |
| `respon_penolong` | `permintaan_id`, `penolong_id`, lokasi penolong, `status_respon` | unik `(permintaan_id, penolong_id)`: satu penolong hanya bisa merespons sekali |

**Seeder:**
* `KategoriDaruratSeeder`: 7 kategori, aman dijalankan berulang kali (*idempotent*).
* `DemoSeeder` (hanya untuk lingkungan local/testing): 7 akun demo, 5 profil, 5 kontak, 6 permintaan, dan 8 respon. Kata sandi semua akun demo adalah `password123`. Akun admin: `admin@carelink.id`.

---

## 4. Daftar endpoint

Alamat dasar: `http://localhost:8080/api` (lewat api-gateway). 🔒 artinya wajib login (header `Authorization: Bearer <token>`).

### Akun (KB-01)
| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/health` | Cek status service (dipakai uji SJK) |
| POST | `/register` | Daftar akun, langsung mendapat token |
| POST | `/login` | Masuk; dibatasi 5 percobaan per menit |
| POST | `/logout` 🔒 | Menghapus token yang sedang dipakai |
| GET | `/me` 🔒 | Data akun yang login |
| PATCH | `/me/pengaturan` 🔒 | Ubah `izin_lokasi`, `izin_notifikasi`, `tampilkan_pin` |

### Profil kesehatan dan kontak darurat (KB-02)
| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/profil-kesehatan` 🔒 | Lihat profil sendiri (404 kalau belum diisi) |
| PUT | `/profil-kesehatan` 🔒 | Buat atau perbarui profil |
| GET | `/kontak-darurat` 🔒 | Daftar kontak sendiri |
| POST | `/kontak-darurat` 🔒 | Tambah kontak |
| PUT | `/kontak-darurat/{id}` 🔒 | Ubah kontak |
| DELETE | `/kontak-darurat/{id}` 🔒 | Hapus kontak |

### Status bantuan / SOS (KB-03)
| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/kategori-darurat` | Daftar kategori (publik) |
| POST | `/permintaan` 🔒 | Tombol SOS ("Saya butuh bantuan") |
| GET | `/permintaan/aktif` 🔒 | Memulihkan layar SOS setelah refresh |
| GET | `/permintaan/{id}` 🔒 | Detail permintaan (korban dan penolongnya saja) |
| POST | `/permintaan/{id}/batal` 🔒 | Korban membatalkan |
| POST | `/permintaan/{id}/selesai` 🔒 | Korban atau penolong menyelesaikan |

### Respons pengguna sekitar (KB-04)
| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/permintaan/sekitar?lat=&lng=&radius=` 🔒 | Permintaan aktif dalam radius, urut dari yang terdekat |
| POST | `/permintaan/{id}/respon` 🔒 | Tombol "Saya akan membantu" |
| PATCH | `/respon/{id}` 🔒 | Penolong memperbarui lokasi atau status (menuju → tiba → selesai) |

### Kartu darurat (KB-05, bagian backend)
| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/permintaan/{id}/profil-korban` 🔒 | Data kesehatan korban untuk penolong, tersaring sesuai privasi |

Dokumentasi lengkap (contoh request dan balasan) ada di `services/core-service/docs/API.md`.

---

## 5. Logika bisnis yang sudah diterapkan

### Siklus status
```
Permintaan : diminta → penolong_menuju → selesai
                    ↘ dibatalkan (hanya selama masih aktif)
Respon     : menuju → tiba → selesai   (hanya boleh maju, tidak bisa mundur)
```
* Satu user hanya boleh punya **satu SOS aktif**; SOS kedua dibalas **409**.
* Respon pertama otomatis mengubah status permintaan dari `diminta` menjadi `penolong_menuju`.
* Saat permintaan selesai atau dibatalkan, semua respon ikut menjadi `selesai`.
* Selesai boleh ditekan oleh **korban atau penolong yang sudah merespons** (kontrak A2). Proses ini dikunci dengan `lockForUpdate`, sehingga kalau dua orang menekan hampir bersamaan, yang kedua mendapat 409.

### Pencarian radius
Pencarian memakai dua tahap supaya cepat dan akurat:
1. **Kotak batas (*bounding box*)** untuk menyaring kandidat memakai index, dengan selisih lintang $\Delta\varphi = \frac{r}{111.320}$ dan selisih bujur $\Delta\lambda = \frac{r}{111.320 \cdot \cos\varphi}$, di mana $r$ adalah radius dalam meter.
2. **Rumus jarak bola (*spherical law of cosines*)** di SQL untuk menghitung `jarak_meter` yang sebenarnya, lalu diurutkan dari yang terdekat (maksimal 50 hasil, tanpa permintaan milik sendiri).

Radius bawaan 5.000 m, maksimal 20.000 m.

### Privasi data kesehatan
* `ProfilKesehatan::dataUntukPenolong()` hanya mengirim kolom yang saklar `bagikan_*`-nya menyala. Kolom yang tidak dibagikan **tidak dikirim sama sekali** (bukan dikirim sebagai `null`).
* `catatan_medis` **tidak pernah** dibagikan.
* `profil-korban` hanya bisa dibuka oleh penolong yang sudah merespons, dan **akses tertutup otomatis** begitu permintaan selesai atau dibatalkan.
* Kontak darurat hanya ikut kalau `bagikan_saat_darurat = true`.
* Hasil `sekitar` dan isi event tidak berisi nama, nomor telepon, maupun catatan korban.

---

## 6. Realtime (Laravel Reverb)

| Channel | Siapa boleh mendengar | Event | Kapan |
|---|---|---|---|
| `private-darurat` | semua user yang login | `permintaan.dibuat` | Ada SOS baru |
| `private-darurat` | sama | `permintaan.status` | Status berubah |
| `private-permintaan.{id}` | korban dan penolong yang merespons | `permintaan.status` | Status berubah |
| `private-permintaan.{id}` | sama | `respon.diperbarui` | Penolong merespons atau memperbarui posisi/status |

* Channel `darurat` dijadikan **privat** (kontrak A1), sehingga koordinat korban tidak bisa dipantau tanpa login.
* Nama field event disamakan dengan REST, yaitu `nama_kategori` dan `penolong.name` (kontrak A6).
* **Sekring siaran** (`App\Support\Siaran::kirim`): kalau server Reverb mati, SOS **tetap tersimpan dan dibalas 201**; hanya notifikasinya yang gagal. Ini mendukung skenario uji SJK.

---

## 7. Keamanan dan penanganan error

* Kata sandi di-hash bcrypt lewat cast `hashed`; tidak ada kata sandi tersimpan dalam bentuk teks biasa.
* Kata sandi dan nama yang isinya **hanya spasi** ditolak (422 "wajib diisi"), karena Laravel memangkas spasi sebelum validasi. Perilaku ini dikunci dengan tes, sebagai tindak lanjut temuan QA TC-EDG-14.
* Pesan login gagal **sama** untuk email tidak terdaftar maupun kata sandi salah, supaya penyerang tidak bisa menebak email mana yang terdaftar.
* *Mass assignment* dijaga: `role`, `user_id`, dan `status` tidak bisa disusupkan lewat request.
* Data milik orang lain dibalas **404** (bukan 403), sehingga keberadaan datanya tidak bocor.
* Semua error dibalas JSON seragam `{"message": "..."}` dalam **bahasa Indonesia**, tanpa *stack trace* (401, 403, 404, 405, 409, 422, 429).
* Waktu disimpan dan dikirim dalam **UTC**; frontend yang mengubahnya ke WIB.

---

## 8. Pengujian

| File tes | Yang diuji |
|---|---|
| `AuthTest` | register, login, logout, `/me`, pengaturan, pembatasan login, role tidak bisa disusupkan, kata sandi spasi |
| `ProfilKesehatanTest` | lihat/isi profil, validasi, filter privasi dengan 3 dataset |
| `KontakDaruratTest` | CRUD, data orang lain 404, butuh login |
| `PermintaanBantuanTest` | SOS, 409 SOS ganda, radius, detail, batal, selesai (A2), aktif (A4), profil korban (A3), zona waktu UTC |
| `ResponPenolongTest` | respon, status hanya maju, 409 respon ganda, 403 respon sendiri |
| `RealtimeTest` | channel privat (A1), isi event tanpa data pribadi, nama field (A6), sekring Reverb mati |
| `ExampleTest` | `/api/health` dan halaman root membalas JSON |

**Cara menjalankan** (MySQL Laragon harus menyala):
```
cd services/core-service
php artisan test
vendor/bin/pint --test
vendor/bin/phpstan analyse --memory-limit=1G
```

**Uji lewat Docker** (sudah dilakukan): health 200, login admin 200, alur SOS → respon → profil korban → selesai berjalan lewat gateway, dan otorisasi channel `private-darurat` (401 tanpa token, 200 dengan token).

**Hasil E2E QA (Playwright, Tahta, 14 Des):** 68 dari 70 lulus. Kedua yang gagal (TC-EDG-14 dan TC-EDG-15) ada di sisi frontend; sisi backend TC-EDG-14 sudah ditambal.

---

## 9. Kesesuaian dengan kebutuhan (KB) dan WBS

| Kebutuhan | Status backend |
|---|---|
| KB-01 Akun, izin & visibilitas pin | ✅ |
| KB-02 Profil kesehatan & privasi | ✅ (upload dokumen medis ke MinIO belum) |
| KB-03 Status bantuan & siklusnya | ✅ (endpoint **riwayat** belum) |
| KB-04 Radius, notifikasi realtime, respons penolong | ✅ |
| KB-05 Kartu darurat & pencabutan akses otomatis | ✅ (panduan AI & faskes milik ai-faskes-service) |

| WBS | Paket kerja | Status |
|---|---|---|
| 2.2 | Database (ERD) & rancangan API | ✅ |
| 3.1 | Modul akun, izin & profil privasi | ✅ |
| 3.2 | Status bantuan, notifikasi realtime & peta radius | ✅ |
| 3.4 | Kartu darurat otomatis (bagian backend) | ✅ dikerjakan lebih awal |
| 3.6 | Integrasi FE-BE, unit test, panel admin | 🟡 unit test ✅, integrasi dan panel admin belum |

**Quality metrics (laporan tengah, Tabel 2):**
* KB-01 Security: ✅ endpoint 🔒 menolak tanpa login, kata sandi di-hash.
* KB-02 Privasi: ✅ data hanya tampil sesuai izin.
* Maintainability: ✅ lewat PR + dokumentasi `docs/API.md`.
* Testability (coverage ≥80%): ⏳ belum diukur (perlu PCOV/Xdebug).
* Performance (cari ≤3 detik, notifikasi ≤5 detik): ⏳ belum diukur.

---

## 10. Yang belum dikerjakan

| No | Pekerjaan | Target | Catatan |
|---|---|---|---|
| 1 | Endpoint riwayat kejadian (KB-03 3.3) | Sprint 2 | Diusulkan ke kontrak API dulu |
| 2 | Menyamakan nama kategori dengan `fallback_p3k.json` | Sprint 2 | Diputuskan bersama Zenifen |
| 3 | Panel admin: CRUD kategori + middleware `role:admin` | 23–28 Des | Diusulkan ke kontrak API dulu |
| 4 | Integrasi dengan frontend | 23–28 Des | Frontend masih mode simulasi |
| 5 | Ukur coverage dan kinerja | 23–28 Des | |
| 6 | Konfigurasi produksi (`APP_ENV=production`, `APP_DEBUG=false`) | Sebelum deploy | Bersama Zenifen |
| 7 | Upload foto/dokumen ke MinIO, Web Push | Opsional (P3) | Kalau sempat |

---

## 11. Catatan untuk anggota tim

* **Dzakki (Frontend):** pakai `echo.private('darurat')` setelah login; field event `nama_kategori` dan `penolong.name`; Register wajib mengirim `no_telepon`; `GET /profil-kesehatan` 404 artinya "belum diisi", bukan error; `GET /permintaan/aktif` 404 juga kondisi normal.
* **Zenifen (System Architect):** `tests.yml` kini memakai service MySQL 8.0; container produksi perlu `APP_ENV=production` dan `APP_DEBUG=false` serta password database baru.
* **Tahta (QA):** akun demo tersedia (lihat bagian 3); reset data Docker dengan `docker compose exec core-service php artisan migrate:fresh --seed --force`.
* **Hanafi (PM):** WBS 3.1 dan 3.2 sisi backend siap untuk Milestone 4.

Riwayat perubahan lengkap per langkah ada di `services/core-service/CATATAN_PERUBAHAN.md`.
