# Kontrak API CareLink

> Status: **DRAF v0.4** (23 Des 2026), disusun oleh System Architect.
> Perlu review Aufaa (backend), Dzakki (frontend), dan Tahta (QA) lewat PR sebelum berlaku.
> Sumber: kode core-service di branch `Aufa` (commit f240243) dan ai-faskes-service di repo.

Kontrak ini adalah "buku menu" antara frontend dan backend. Backend wajib membalas **persis** seperti yang tertulis di sini. Kalau ada yang perlu diubah, ubah file ini dulu lewat PR, baru kodenya.

Sejak v0.2, bentuk API core-service mengikuti kode yang sudah dibuat Aufaa. Contoh balasan lengkap, akun demo, dan contoh kode Echo ada di `services/core-service/docs/API.md`. Kalau kedua file berbeda, kontrak ini yang dipakai.

Bagian bertanda 🔧 **belum ada di kode** dan diminta ke Aufaa. Daftarnya di bawah ini.

---

## Permintaan perubahan untuk Aufaa 🔧

| No | Yang diminta | Kenapa | Kapan | Detail |
| :---: | :--- | :--- | :--- | :--- |
| A1 | Channel `darurat` dijadikan **privat**, boleh untuk semua user yang login | Sekarang publik, jadi koordinat orang yang minta tolong bisa dipantau tanpa login | Sebelum merge | Bagian 9 |
| A2 | `POST /permintaan/{id}/selesai` juga boleh dipanggil **penolong yang sudah merespons** | Kalau korban pingsan, tidak ada yang bisa menutup SOS | Sebelum merge | Bagian 5 |
| A3 | Tambah `no_telepon` korban di `GET /permintaan/{id}/profil-korban` | Penolong perlu bisa menelepon korban | Sebelum merge | Bagian 7 |
| A4 | Endpoint baru `GET /permintaan/aktif` | Memulihkan layar SOS setelah refresh atau ganti HP | Sebelum merge | Bagian 5 |
| A5 | Endpoint baru `PATCH /me/pengaturan` | `izin_lokasi`, `izin_notifikasi`, dan `tampilkan_pin` belum bisa diubah | Boleh menyusul (P2) | Bagian 3 |
| A6 | Nama field di event disamakan dengan REST: `name` dan `nama_kategori`, bukan `nama` | Frontend bisa memakai komponen yang sama untuk data REST dan event | Sebaiknya sebelum merge | Bagian 9 |

---

## 0. Aturan umum

| Hal | Aturan |
| :--- | :--- |
| Alamat dasar | `http://localhost:8080/api` (lokal), `https://<domain>/api` (server). Semua lewat api-gateway. |
| Format | JSON. Frontend selalu mengirim header `Accept: application/json`. |
| Login | Token Sanctum: header `Authorization: Bearer <token>`. Endpoint bertanda 🔒 wajib login; bertanda 🔒👑 khusus admin (`role` = `admin`). |
| Bentuk sukses | **core-service: isi langsung, tanpa bungkus `data`.** ai-faskes-service: isi utama di dalam `data` (bagian 8). |
| Bentuk error | `{ "message": "...", "errors": { "field": ["pesan"] } }` (`errors` hanya untuk 422). `message` berbahasa Indonesia dan bisa langsung ditampilkan. |
| Nama field | `snake_case`, bahasa Indonesia mengikuti nama kolom tabel (kecuali `name`, `email`, `password` bawaan Laravel). |
| Tanggal | ISO 8601 dalam **UTC**, mis. `2026-12-10T14:45:00.000000Z`. Frontend yang mengubah ke WIB. |
| Koordinat | Angka desimal (bukan string). `latitude` -90..90, `longitude` -180..180. |
| Boolean | `true`/`false` (bukan 0/1), walaupun di database `TINYINT(1)`. |

Di axios, isi balasan core-service dibaca dari `response.data`, sedangkan ai-faskes-service dari `response.data.data`.

### Kode status

| Kode | Arti | Contoh |
| :---: | :--- | :--- |
| 200 | Berhasil | Ambil profil, logout |
| 201 | Berhasil dibuat | SOS terkirim |
| 204 | Berhasil, tanpa isi | Hapus kontak |
| 401 | Belum login / token tidak berlaku. Hapus token, arahkan ke Login | Tanpa header Authorization |
| 403 | Login, tapi tidak berhak | Membatalkan SOS milik orang lain |
| 404 | Data tidak ada | `/permintaan/999` |
| 405 | Method salah | `DELETE /me` |
| 409 | Bentrok dengan kondisi sekarang | SOS saat masih punya SOS aktif |
| 422 | Input salah | `latitude` kosong |
| 429 | Terlalu banyak percobaan | Login lebih dari 5 kali per menit |
| 503 | Service sedang mati | Dibalas api-gateway saat kontainer mati |

---

## 1. Prioritas pengerjaan

| Prioritas | Endpoint | Alasan |
| :---: | :--- | :--- |
| **P1 (wajib demo)** | Auth, kategori, SOS, permintaan sekitar, respon penolong, batal/selesai, realtime, panduan P3K, faskes | Alur inti demo expo |
| P2 | Profil kesehatan (+ versi yang dibagikan ke penolong), kontak darurat, pengaturan izin | Fitur pendukung |
| P3 | Foto profil, dokumen medis (MinIO), web push | Kalau sempat |

---

## 2. Autentikasi (core-service)

### P1 · `POST /register`
Kirim:
```json
{ "name": "Rina Putri", "email": "rina@mail.com", "no_telepon": "081234567890", "password": "rahasia123" }
```
Aturan: semua wajib; `name` maks 100; `email` maks 100 dan unik; `password` min 8 karakter; `no_telepon` maks 20 karakter. Kalau form punya isian konfirmasi kata sandi, frontend yang mengeceknya.

Balasan **201**:
```json
{
  "token": "1|abc...",
  "user": {
    "id": 1, "name": "Rina Putri", "email": "rina@mail.com", "email_verified_at": null,
    "no_telepon": "081234567890", "role": "user", "latitude": null, "longitude": null,
    "izin_lokasi": false, "izin_notifikasi": false, "tampilkan_pin": true,
    "foto_profil_path": null, "created_at": "...", "updated_at": "..."
  }
}
```
Error **422**: email sudah dipakai, password kurang dari 8, dst.

### P1 · `POST /login`
Kirim: `{ "email": "rina@mail.com", "password": "rahasia123" }`
Balasan **200**: sama dengan register (`token` + `user`).
Error **422**: `{ "message": "Email atau kata sandi salah.", "errors": { "email": ["Email atau kata sandi salah."] } }`
Error **429**: lebih dari 5 percobaan per menit.

### P1 · `POST /logout` 🔒
Menghapus token yang sedang dipakai. Balasan **200**: `{ "message": "Berhasil keluar." }`

### P1 · `GET /me` 🔒
Balasan **200**: objek user seperti di atas. `role` berisi `user` atau `admin`.

---

## 3. Pengguna: lokasi dan pengaturan (core-service)

Lokasi user **tidak** disimpan berkala di server. Calon penolong mengirim posisinya lewat query di `GET /permintaan/sekitar`, jadi endpoint `PATCH /user/lokasi` dari v0.1 dihapus.

### 🔧 A5 · P2 · `PATCH /me/pengaturan` 🔒
Kirim (boleh sebagian): `{ "izin_lokasi": true, "izin_notifikasi": true, "tampilkan_pin": false }`
Balasan **200**: objek user.

---

## 4. Kategori darurat (core-service)

Setiap kategori punya tiga pengenal:

| Pengenal | Contoh | Sifat | Dipakai untuk |
| :--- | :--- | :--- | :--- |
| `id` | `2` | Bisa berbeda antar database (laptop, server) | `kategori_id` saat membuat SOS |
| `kode` | `sesak_napas` | **Tetap selamanya**, sama di semua sistem, tidak bisa diubah | Mencocokkan kategori di frontend dan `kategori_kondisi` di layanan AI |
| `nama_kategori` | `Sesak Napas` | Untuk dibaca manusia, bisa diganti admin | Tampilan |

Jangan mencocokkan kategori lewat `id` yang ditulis langsung di kode, atau lewat `nama_kategori`. Pakai `kode`.

Kode resmi (sama dengan kunci `fallback_p3k.json` di ai-faskes-service):

| id (seeder) | kode | nama_kategori |
| :---: | :--- | :--- |
| 1 | `pingsan` | Pingsan |
| 2 | `sesak_napas` | Sesak Napas |
| 3 | `kecelakaan_lalu_lintas` | Kecelakaan |
| 4 | `kejang` | Kejang |
| 5 | `perdarahan` | Perdarahan |
| 6 | `luka_bakar` | Luka Bakar |
| 7 | `lainnya` | Lainnya (layanan AI membalas panduan `umum`) |

### P1 · `GET /kategori-darurat`
Tidak perlu login (dipakai juga di halaman darurat cadangan). Hanya kategori **aktif**, urut berdasarkan `id`.
Balasan **200**:
```json
[
  { "id": 1, "kode": "pingsan", "nama_kategori": "Pingsan", "ikon": "ico_pingsan.svg", "deskripsi": "Penurunan kesadaran mendadak",
    "aktif": true, "created_at": "...", "updated_at": "..." }
]
```
Kategori yang dinonaktifkan admin tidak muncul di sini, tapi SOS lama yang memakainya tetap tampil lengkap.

### Admin: kelola kategori 🔒👑
Hanya untuk user dengan `role` = `admin`. User biasa mendapat **403** `{ "message": "Hanya admin yang bisa!" }`, tamu mendapat **401**.
Kategori **tidak bisa dihapus**, hanya dinonaktifkan, supaya riwayat SOS tetap utuh.

#### `GET /admin/kategori-darurat` 🔒👑
Semua kategori, **termasuk yang nonaktif**. Bentuk sama dengan `GET /kategori-darurat`.

#### `POST /admin/kategori-darurat` 🔒👑
Kirim:
```json
{ "kode": "gigitan_ular", "nama_kategori": "Gigitan Ular", "ikon": "ico_lainnya.svg", "deskripsi": "Gigitan ular berbisa" }
```
Aturan: `kode` wajib, unik, maks 50, hanya huruf kecil, angka, dan garis bawah di tengah (`gigitan_ular` boleh, `Gigitan Ular` dan `_ular` tidak); `nama_kategori` wajib, unik, maks 80; `ikon` opsional, maks 100; `deskripsi` opsional, maks 255.
Balasan **201**: kategori baru, dengan `aktif: true`. Error **422** kalau aturan dilanggar.

#### `PATCH /admin/kategori-darurat/{id}` 🔒👑
Kirim kolom yang ingin diubah saja, misalnya `{ "aktif": false }` untuk menonaktifkan, atau `{ "nama_kategori": "Sesak Nafas" }`.
Boleh diubah: `nama_kategori` (unik), `ikon`, `deskripsi`, `aktif` (boolean). **`kode` tidak bisa diubah**: kalau ikut dikirim, nilainya diabaikan.
Balasan **200**: kategori setelah diubah. Error **404** kategori tidak ada; **422** aturan dilanggar.

---

## 5. Permintaan bantuan / SOS (core-service)

Status `permintaan_bantuan.status`: `diminta` → `penolong_menuju` → `selesai`, atau `dibatalkan` kapan saja sebelum selesai. "Aktif" berarti `diminta` atau `penolong_menuju`.

### Objek `PermintaanBantuan`
```json
{
  "id": 12, "user_id": 1, "kategori_id": 1,
  "latitude": -7.687, "longitude": 110.412,
  "catatan_singkat": "Pingsan di depan gedung FTI",
  "status": "diminta",
  "waktu_mulai": "2026-12-10T14:45:00.000000Z", "waktu_selesai": null,
  "created_at": "...", "updated_at": "...",
  "kategori": { "id": 1, "kode": "pingsan", "nama_kategori": "Pingsan", "ikon": "ico_pingsan.svg" }
}
```
`kategori` (berisi `id`, `kode`, `nama_kategori`, `ikon`) ikut di balasan buat SOS, detail, `/sekitar`, dan `/riwayat`, tapi **tidak** di balasan batal dan selesai.

### P1 · `POST /permintaan` 🔒 (tombol SOS)
Kirim:
```json
{ "kategori_id": 1, "latitude": -7.6870, "longitude": 110.4120, "catatan_singkat": "Pingsan di depan gedung FTI" }
```
Aturan: `kategori_id` wajib, ada di tabel, dan kategorinya **aktif** (kategori nonaktif dibalas **422** "Kategori darurat yang dipilih tidak tersedia."); `latitude`/`longitude` wajib; `catatan_singkat` opsional, maks 500 karakter.
Balasan **201**: `<PermintaanBantuan>`
Error **409**: `{ "message": "Anda masih memiliki permintaan bantuan yang aktif." }` (satu user hanya boleh punya 1 permintaan aktif).
Efek samping: event `permintaan.dibuat`. Kalau Reverb mati, SOS tetap tersimpan dan balasan tetap 201.

### 🔧 A4 · P1 · `GET /permintaan/aktif` 🔒
Permintaan aktif milik user yang login (untuk memulihkan layar setelah refresh).
Balasan **200**: sama dengan `GET /permintaan/{id}`.
Error **404**: `{ "message": "Tidak ada permintaan aktif." }`. Ini kondisi normal, jangan ditampilkan sebagai error.

### P1 · `GET /permintaan/riwayat` 🔒
Riwayat SOS yang sudah berakhir (`selesai` atau `dibatalkan`), sebagai korban dan sebagai penolong. Urut terbaru (`waktu_mulai`), maks 50. Tanpa parameter.
Balasan **200** (array kosong `[]` kalau belum ada riwayat):
```json
[
  { "id": 6, "kategori_id": 2, "catatan_singkat": "Sesak napas setelah lari", "status": "dibatalkan",
    "waktu_mulai": "2026-12-07T00:45:00.000000Z", "waktu_selesai": "2026-12-20T08:59:51.000000Z",
    "kategori": { "id": 2, "kode": "sesak_napas", "nama_kategori": "Sesak Napas", "ikon": "ico_sesak.svg" }, "peran": "minta" },
  { "id": 2, "kategori_id": 2, "status": "selesai",
    "waktu_mulai": "2026-12-02T07:10:00.000000Z", "waktu_selesai": "2026-12-02T07:30:00.000000Z",
    "kategori": { "id": 2, "kode": "sesak_napas", "nama_kategori": "Sesak Napas", "ikon": "ico_sesak.svg" }, "peran": "bantu" }
]
```
`peran`: `minta` (user sebagai korban) atau `bantu` (user sebagai penolong). Untuk `bantu`, `catatan_singkat` dan identitas korban sengaja tidak dikirim, sama dengan aturan `profil-korban`.
Catatan frontend: `Riwayat.jsx` sekarang memakai field `kondisi`, `dibuat`, `selesai`, `catatan`. Petakan dari `kategori.kode` (atau `kategori.nama_kategori` untuk teks tampilan), `waktu_mulai`, `waktu_selesai`, `catatan_singkat`.

### P1 · `GET /permintaan/sekitar?lat=-7.6881&lng=110.4142&radius=2000` 🔒
Untuk calon penolong: permintaan aktif dalam radius, urut terdekat, maks 50, tanpa permintaan milik sendiri.
`lat` dan `lng` wajib. `radius` dalam meter, opsional, default **5000**, maks 20000. Frontend mengirim radius dari pengaturan user.
Balasan **200**:
```json
[
  { "id": 12, "kategori_id": 1, "latitude": -7.687, "longitude": 110.412, "status": "diminta",
    "waktu_mulai": "2026-12-10T14:45:00.000000Z", "jarak_meter": 274.7528,
    "kategori": { "id": 1, "kode": "pingsan", "nama_kategori": "Pingsan", "ikon": "ico_pingsan.svg" } }
]
```
Nama, telepon, dan catatan korban sengaja tidak dikirim. `jarak_meter` berupa desimal, dibulatkan di frontend.

### P1 · `GET /permintaan/{id}` 🔒
Hanya untuk **korban** atau **penolong yang sudah merespons** (selain itu 403). Bisa dipakai untuk polling kalau realtime terputus.
Balasan **200**: `<PermintaanBantuan>` ditambah daftar penolong:
```json
{
  "...": "semua field PermintaanBantuan",
  "respon": [
    { "id": 5, "permintaan_id": 12, "penolong_id": 3, "latitude_penolong": -7.689, "longitude_penolong": 110.415,
      "status_respon": "menuju", "created_at": "...", "updated_at": "...", "penolong": { "id": 3, "name": "Doni" } }
  ]
}
```

### P1 · `POST /permintaan/{id}/batal` 🔒
Hanya korban, hanya saat permintaan aktif. Tanpa body.
Balasan **200**: permintaan dengan status `dibatalkan` dan `waktu_selesai` terisi. Semua respon penolong jadi `selesai`.
Error **403** bukan pemilik; **409** permintaan sudah tidak aktif. Efek samping: event `permintaan.status`.

### P1 · `POST /permintaan/{id}/selesai` 🔒
Tanpa body. Mengisi `waktu_selesai`, status jadi `selesai`, semua respon jadi `selesai`.
🔧 **A2:** boleh untuk korban **dan** penolong yang sudah merespons. Kode sekarang hanya mengizinkan korban.
Balasan **200**: permintaan + array `respon` (tanpa nama penolong). Error **403**, **409** seperti di atas. Efek samping: event `permintaan.status`.

---

## 6. Respon penolong (core-service)

Status `respon_penolong.status_respon`: `menuju` → `tiba` → `selesai`.

### P1 · `POST /permintaan/{id}/respon` 🔒 ("Saya akan membantu")
Kirim: `{ "latitude_penolong": -7.6890, "longitude_penolong": 110.4150 }` (keduanya wajib)
Balasan **201**:
```json
{ "id": 5, "permintaan_id": 12, "penolong_id": 3, "latitude_penolong": -7.689, "longitude_penolong": 110.415, "status_respon": "menuju", "created_at": "...", "updated_at": "..." }
```
Simpan `id` respon dan `permintaan_id` di frontend, karena keduanya dipakai untuk update lokasi dan membuka detail.
Error **403** merespons permintaan sendiri; **409** sudah pernah merespons atau permintaan sudah tidak aktif.
Efek samping: kalau status permintaan masih `diminta`, berubah ke `penolong_menuju` dan event `permintaan.status` dikirim. Event `respon.diperbarui` selalu dikirim.

### P1 · `PATCH /respon/{id}` 🔒 (update lokasi / status penolong)
`{id}` adalah **id respon**, bukan id permintaan. Hanya pemilik respon. Dipanggil berkala selama menuju (usul: tiap 10 detik) dan saat tiba.
Kirim (boleh sebagian): `{ "latitude_penolong": -7.6880, "longitude_penolong": 110.4135, "status_respon": "tiba" }`
Balasan **200**: objek respon.
Error **403** bukan respon sendiri; **409** permintaan sudah tidak aktif (hentikan pengiriman lokasi); **422** status mundur, mis. `tiba` ke `menuju`.
Efek samping: event `respon.diperbarui`.

---

## 7. Profil kesehatan dan kontak darurat (core-service) · P2

### `GET /profil-kesehatan` 🔒
Balasan **200**:
```json
{
  "id": 2, "user_id": 1,
  "golongan_darah": "O+", "alergi": "Penisilin", "riwayat_penyakit": "Asma",
  "obat_rutin": "Salbutamol", "catatan_medis": null, "dokumen_medis_path": null,
  "bagikan_golongan_darah": true, "bagikan_alergi": true, "bagikan_riwayat_penyakit": false,
  "bagikan_obat_rutin": false, "bagikan_dokumen_medis": false,
  "created_at": "...", "updated_at": "..."
}
```
Error **404**: `{ "message": "Profil kesehatan belum diisi." }`. Arahkan user ke halaman isi profil.

### `PUT /profil-kesehatan` 🔒
Membuat profil kalau belum ada, memperbarui kalau sudah. Cukup kirim field yang berubah. Balasan **200**: sama dengan GET.
`golongan_darah` teks maks 5 karakter atau null; frontend memakai pilihan `A+ A- B+ B- AB+ AB- O+ O-`. Field teks lain maks 2000 karakter. `dokumen_medis_path` tidak bisa diisi dari sini.

### `GET /permintaan/{id}/profil-korban` 🔒
Hanya untuk penolong yang sudah merespons, dan hanya selama permintaan masih aktif (selain itu 403).
Balasan **200**:
```json
{
  "nama": "Rina Putri",
  "no_telepon": "081234567890",
  "profil": { "golongan_darah": "O+", "alergi": "Penisilin" },
  "kontak_darurat": [ { "nama_kontak": "Ibu", "hubungan": "Orang tua", "nomor_telepon": "0812..." } ]
}
```
- 🔧 **A3:** `no_telepon` belum ada di kode sekarang.
- `profil` hanya berisi field yang `bagikan_* = true`; field lain **tidak dikirim sama sekali**. Nilainya `null` kalau korban belum mengisi profil.
- `catatan_medis` tidak pernah dibagikan.
- `kontak_darurat` hanya berisi kontak dengan `bagikan_saat_darurat = true`.

### Kontak darurat 🔒
| Endpoint | Isi | Balasan |
| :--- | :--- | :--- |
| `GET /kontak-darurat` | - | 200 `[ ... ]` |
| `POST /kontak-darurat` | `nama_kontak` (maks 100), `hubungan` (maks 50), `nomor_telepon` (maks 20), `bagikan_saat_darurat` (opsional, default `true`) | 201 objek kontak |
| `PUT /kontak-darurat/{id}` | sama dengan POST, boleh sebagian | 200 objek kontak |
| `DELETE /kontak-darurat/{id}` | - | 204 |

Kontak milik user lain → 404 (jangan bocorkan bahwa datanya ada).

---

## 8. ai-faskes-service (sudah ada di repo)

Endpoint ini **sudah dibuat** di `services/ai-faskes-service/index.php`; kontrak ini hanya mencatat bentuknya. Semua tanpa login.

### P1 · `POST /assistant/guidance`
Kirim: `{ "id_permintaan": 12, "kategori_kondisi": "pingsan", "deskripsi": "tidak sadar 2 menit" }`
Isi `kategori_kondisi` dengan `kategori.kode` dari core-service (Bagian 4); kodenya sudah sama dengan kunci `fallback_p3k.json`.
(`id_permintaan` wajib bilangan bulat positif; `kategori_kondisi` wajib, maks 100; `deskripsi` opsional, dipotong 500.)
Balasan **200**:
```json
{ "data": { "id": 7, "id_permintaan": 12, "kategori_kondisi": "pingsan", "judul": "Panduan P3K: pingsan",
            "langkah": ["Baringkan korban...", "..."], "sumber": "ai", "tersimpan": true },
  "disclaimer": "...", "nomor_darurat": "119" }
```
`sumber` = `ai` atau `statis_fallback` (AI mati / tidak ada API key). Error **422** format Laravel.

### P1 · `GET /assistant/faskes?lat=-7.687&lng=110.412&radius=5000`
`radius` meter, 500–20000, default 5000.
Balasan **200**: `{ "data": [ { "nama": "RSUP Dr. Sardjito", "jenis": "rumah_sakit", "latitude": -7.7685, "longitude": 110.3735, "alamat": "Jl. Kesehatan No. 1, ...", "jarak_km": 1.2, "google_maps_url": "https://www.google.com/maps/dir/?api=1&destination=..." } ], "sumber": "overpass", "nomor_darurat": "119" }` (maks 10, urut terdekat; `sumber` = `overpass` atau `statis_fallback`).

### `GET /assistant/health` dan `GET /health`
Cek status service (dipakai halaman darurat cadangan dan uji SJK).

---

## 9. Realtime (Laravel Reverb)

Koneksi lewat `frontend/src/services/echo.js`. Otorisasi channel privat: `POST /api/broadcasting/auth` dengan token Sanctum (sudah aktif di core-service).

Nama event didengarkan dengan titik di depan, mis. `.listen('.permintaan.dibuat', ...)`.

| Channel | Siapa boleh | Event | Isi (payload) | Kapan |
| :--- | :--- | :--- | :--- | :--- |
| `darurat` (🔧 A1: privat) | semua user yang login | `permintaan.dibuat` | `{ id, kategori: { kode, nama_kategori, ikon }, latitude, longitude, status, waktu_mulai }` | SOS baru |
| `darurat` (🔧 A1: privat) | sama | `permintaan.status` | `{ id, status, waktu_selesai }` | Status jadi `penolong_menuju`, `selesai`, atau `dibatalkan` |
| `permintaan.{id}` (privat) | korban + penolong yang merespons | `permintaan.status` | sama seperti di atas | sama |
| `permintaan.{id}` (privat) | sama | `respon.diperbarui` | `{ id, penolong: { id, name }, latitude_penolong, longitude_penolong, status_respon }` | Penolong baru merespons, atau lokasi/statusnya berubah |

- 🔧 **A1:** kode sekarang memakai channel publik. Setelah diubah, frontend memakai `echo.private('darurat')`, bukan `echo.channel('darurat')`. Contoh di komentar `echo.js` dan di `API.md` ikut disesuaikan.
- 🔧 **A6:** kode sekarang mengirim `kategori.nama` dan `penolong.nama`. Tabel di atas memakai nama yang diminta.
- `permintaan.dibuat` dikirim ke **semua** user yang login, tanpa disaring jarak, termasuk ke korban sendiri. Frontend menghitung jarak dan hanya menampilkan yang masuk radius pengaturan user.
- Payload `darurat` tidak berisi nama, telepon, maupun catatan korban.
- Siapkan polling ke `GET /permintaan/{id}` atau `GET /permintaan/sekitar` kalau koneksi realtime terputus.

---

## 10. Hal yang perlu diputuskan tim (dibahas di PR)

1. **Isian `no_telepon` di `Register.jsx`.** Backend mewajibkannya, tapi form belum punya isian ini. Usul: tambah di form.
2. ~~**Nama kategori untuk panduan AI.**~~ Diputuskan di v0.4: kolom `kode` yang mengikuti `fallback_p3k.json` (Bagian 4). Yang masih terbuka: tombol SOS frontend punya **alergi berat** dan **gula darah rendah**, tapi keduanya belum ada di database maupun di layanan AI (sekarang dikirim sebagai `lainnya`). Dijadikan kategori resmi atau tidak? Kalau ya, isi panduan P3K-nya perlu dicek dulu.
3. **Siapa boleh menekan selesai (A2).** Kalau ada beberapa penolong, apakah satu penolong cukup untuk menutup SOS, atau harus yang statusnya sudah `tiba`?
4. **Interval update lokasi penolong**: 10 detik cukup?
5. **Web push** (`users.push_subscription`) masuk P3, atau dibuang saja untuk expo?
6. **Tipe `panduan_ai.id_permintaan`** `INT` vs `permintaan_bantuan.id` `BIGINT UNSIGNED`. Aman untuk demo, tapi sebaiknya disamakan jadi `BIGINT UNSIGNED`.

---

## Riwayat

| Versi | Perubahan |
| :--- | :--- |
| v0.4 | Kategori: kolom `kode` (tetap, mengikuti `fallback_p3k.json`) dan `aktif`; publik hanya melihat kategori aktif; SOS menolak kategori nonaktif; endpoint admin `GET`/`POST`/`PATCH /admin/kategori-darurat`; `kategori.kode` ikut di balasan SOS dan event `permintaan.dibuat`; "Pendarahan" menjadi "Perdarahan". |
| v0.3 | Endpoint baru `GET /permintaan/riwayat` (riwayat SOS sebagai korban dan penolong). |
| v0.2 | Mengikuti kode core-service Aufaa: tanpa bungkus `data`, alamat `/permintaan` dan `/me`, event `respon.diperbarui`, lokasi lewat query. Menambah permintaan perubahan A1 sampai A6. |
| v0.1 | Draf awal. |
