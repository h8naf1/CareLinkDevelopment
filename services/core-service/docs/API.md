# Dokumentasi API core-service CareLink

Untuk tim frontend. Semua contoh balasan di bawah diambil dari hasil uji sungguhan terhadap data demo (10 Desember 2026), bukan dikarang. Nilai `id`, token, dan waktu akan berbeda di laptopmu.

---

## 1. Dasar

### Base URL

| Cara menjalankan | Base URL |
|---|---|
| Docker (lewat Nginx api-gateway) | `http://localhost:8080/api` |
| `php artisan serve` (Laragon) | `http://127.0.0.1:8000/api` |

### Header

| Header | Kapan | Nilai |
|---|---|---|
| `Accept` | **selalu** | `application/json`. Tanpa header ini, error bisa dibalas dalam bentuk halaman HTML |
| `Content-Type` | request yang punya body | `application/json` |
| `Authorization` | endpoint bertanda 🔒 | `Bearer <token>` (token dari `/login` atau `/register`) |

### Format error

Semua error memakai **satu kunci yang sama: `message`**, dalam bahasa Indonesia, sehingga cukup ditampilkan apa adanya di toast. `pesanError()` di `api.js` sudah membaca `response.data.message`.

```json
{"message": "Data tidak ditemukan."}
```

Error validasi (422) menambahkan `errors`, berisi pesan per kolom. Bagian ini cocok untuk menandai input yang salah di formulir:

```json
{
  "message": "Nama wajib diisi. (dan 3 kesalahan lainnya)",
  "errors": {
    "name": ["Nama wajib diisi."],
    "email": ["Email wajib diisi."],
    "password": ["Kata sandi wajib diisi."],
    "no_telepon": ["Nomor telepon wajib diisi."]
  }
}
```

### Arti kode status

| Kode | Arti | Contoh `message` |
|---|---|---|
| 200 | Berhasil | |
| 201 | Data baru berhasil dibuat | |
| 204 | Berhasil, tanpa isi (hapus) | |
| 401 | Belum login, atau token sudah tidak berlaku | "Silakan masuk terlebih dahulu." |
| 403 | Sudah login, tetapi tidak berhak | "Bukan permintaan Anda." |
| 404 | Data tidak ada, atau milik orang lain | "Data tidak ditemukan." |
| 405 | Method salah (misalnya `DELETE /me`) | "Metode tidak didukung untuk alamat ini." |
| 409 | Bentrok dengan keadaan data saat ini | "Anda masih memiliki permintaan bantuan yang aktif." |
| 422 | Input tidak valid | lihat `errors` |
| 429 | Terlalu banyak percobaan login | "Terlalu banyak percobaan. Coba lagi dalam 59 detik." |

> **401 artinya token tidak berlaku lagi.** Hapus token yang tersimpan, lalu arahkan user ke halaman Login.

---

## 2. Ringkasan endpoint

🔒 = wajib header `Authorization: Bearer <token>`.

| Method | Path | Login | Siapa yang boleh |
|---|---|---|---|
| GET | `/health` | | siapa saja |
| POST | `/register` | | siapa saja |
| POST | `/login` | | siapa saja (maks. 5 percobaan per menit) |
| POST | `/logout` | 🔒 | pemilik token |
| GET | `/me` | 🔒 | pemilik token |
| PATCH | `/me/pengaturan` | 🔒 | pemilik token |
| GET | `/kategori-darurat` | | siapa saja |
| GET | `/profil-kesehatan` | 🔒 | pemilik profil |
| PUT | `/profil-kesehatan` | 🔒 | pemilik profil |
| GET | `/kontak-darurat` | 🔒 | pemilik kontak |
| POST | `/kontak-darurat` | 🔒 | user login |
| PUT/PATCH | `/kontak-darurat/{id}` | 🔒 | pemilik kontak |
| DELETE | `/kontak-darurat/{id}` | 🔒 | pemilik kontak |
| POST | `/permintaan` | 🔒 | user login (tombol SOS) |
| GET | `/permintaan/aktif` | 🔒 | user login (SOS aktif miliknya sendiri) |
| GET | `/permintaan/sekitar` | 🔒 | user login (calon penolong) |
| GET | `/permintaan/{id}` | 🔒 | korban atau penolongnya |
| POST | `/permintaan/{id}/batal` | 🔒 | korban |
| POST | `/permintaan/{id}/selesai` | 🔒 | korban atau penolong yang sudah merespons |
| POST | `/permintaan/{id}/respon` | 🔒 | user login, bukan korban ("Saya bantu") |
| GET | `/permintaan/{id}/profil-korban` | 🔒 | penolong yang sudah merespons, selama permintaan aktif |
| PATCH | `/respon/{id}` | 🔒 | penolong pemilik respon |
| POST | `/broadcasting/auth` | 🔒 | otomatis dipakai Echo untuk channel privat |

---

## 3. Akun

### POST `/register`

Field wajib: `name` (maks. 100), `email` (maks. 100, unik), `password` (min. 8), **`no_telepon` (maks. 20)**.

```json
{"name": "Budi Santoso", "email": "budi@carelink.id", "password": "rahasia123", "no_telepon": "081234567890"}
```

**201**:
```json
{
  "token": "4|S1zId2tt8aQDEXfQBsBBjWqrpZcX2uerOkxAva272b489e1a",
  "user": {
    "id": 8, "name": "Budi Santoso", "email": "budi@carelink.id", "email_verified_at": null,
    "no_telepon": "081234567890", "role": "user",
    "latitude": null, "longitude": null,
    "izin_lokasi": false, "izin_notifikasi": false, "tampilkan_pin": true,
    "foto_profil_path": null,
    "created_at": "2026-12-10T15:40:46.000000Z", "updated_at": "2026-12-10T15:40:46.000000Z"
  }
}
```

**422**: `{"message": "Email sudah dipakai.", "errors": {"email": ["Email sudah dipakai."]}}`

> `role` tidak bisa diisi dari formulir. Kalau dikirim, nilainya diabaikan dan akun tetap `user`.

### POST `/login`

```json
{"email": "aufaa@carelink.id", "password": "password123"}
```

**200**: bentuknya sama dengan `/register` (`{ token, user }`).

| Kode | Kapan |
|---|---|
| 422 | Email atau kata sandi salah. Pesannya sengaja sama untuk keduanya: `{"message": "Email atau kata sandi salah.", "errors": {"email": ["Email atau kata sandi salah."]}}` |
| 429 | Lebih dari 5 percobaan dalam 1 menit. Header `Retry-After` berisi jumlah detik tunggu |

### POST `/logout` 🔒

**200**: `{"message": "Berhasil keluar."}`. Token yang dipakai langsung tidak berlaku. Hapus juga token dari penyimpanan frontend.

### GET `/me` 🔒

**200**: objek `user`, sama seperti di `/login`. Pakai `role` untuk menentukan halaman admin (`"admin"`) atau user (`"user"`).

### PATCH `/me/pengaturan` 🔒

Mengubah saklar izin. Semua field opsional, cukup kirim yang berubah: `izin_lokasi`, `izin_notifikasi`, `tampilkan_pin` (boolean).

```json
{"izin_lokasi": true, "tampilkan_pin": false}
```

**200**: objek `user` terbaru, sama seperti `/me`. Field lain (mis. `name`, `role`) diabaikan kalau ikut dikirim.
**422**: `{"message": "Izin lokasi harus bernilai benar atau salah.", "errors": {"izin_lokasi": ["Izin lokasi harus bernilai benar atau salah."]}}`

---

## 4. Kategori darurat

### GET `/kategori-darurat`

Tidak perlu login. Urut berdasarkan `id`. **200** (dipotong, total 7 kategori):

```json
[
  {"id": 1, "nama_kategori": "Pingsan", "ikon": "ico_pingsan.svg", "deskripsi": "Penurunan kesadaran mendadak", "created_at": "...", "updated_at": "..."},
  {"id": 2, "nama_kategori": "Sesak Napas", "ikon": "ico_sesak.svg", "deskripsi": "Kesulitan bernapas atau serangan asma", "created_at": "...", "updated_at": "..."}
]
```

Daftar lengkap: 1 Pingsan, 2 Sesak Napas, 3 Kecelakaan, 4 Kejang, 5 Pendarahan, 6 Luka Bakar, 7 Lainnya.

---

## 5. Profil kesehatan

### GET `/profil-kesehatan` 🔒

**200**:
```json
{
  "id": 2, "user_id": 2, "golongan_darah": "A",
  "alergi": null, "riwayat_penyakit": null, "obat_rutin": null, "catatan_medis": "Sehat",
  "dokumen_medis_path": null,
  "bagikan_golongan_darah": true, "bagikan_alergi": false, "bagikan_riwayat_penyakit": false,
  "bagikan_obat_rutin": false, "bagikan_dokumen_medis": false,
  "created_at": "2026-12-10T15:40:39.000000Z", "updated_at": "2026-12-10T15:40:39.000000Z"
}
```

**404** `{"message": "Profil kesehatan belum diisi."}`: user belum pernah mengisi profil. Arahkan user ke halaman isi profil.

### PUT `/profil-kesehatan` 🔒

Satu endpoint untuk **membuat sekaligus memperbarui**. Cukup kirim kolom yang berubah, karena kolom yang tidak dikirim tidak ikut berubah.

| Field | Aturan |
|---|---|
| `golongan_darah` | teks, maks. 5, boleh `null` |
| `alergi`, `riwayat_penyakit`, `obat_rutin`, `catatan_medis` | teks, maks. 2000, boleh `null` |
| `bagikan_golongan_darah`, `bagikan_alergi`, `bagikan_riwayat_penyakit`, `bagikan_obat_rutin`, `bagikan_dokumen_medis` | `true`/`false` |

```json
{"alergi": "Udang", "bagikan_alergi": true}
```

**200**: profil lengkap setelah diperbarui (bentuknya sama dengan GET).
**422** contoh: `{"message": "Golongan darah tidak boleh lebih dari 5 karakter. (dan 1 kesalahan lainnya)", "errors": {"golongan_darah": ["Golongan darah tidak boleh lebih dari 5 karakter."], "bagikan_alergi": ["Izin berbagi alergi harus bernilai benar atau salah."]}}`

**Saklar `bagikan_*`** menentukan data mana yang boleh dilihat penolong saat SOS. Default untuk profil baru: golongan darah dan alergi **dibagikan**, sedangkan riwayat penyakit, obat rutin, dan dokumen medis **disembunyikan**. `catatan_medis` **tidak pernah** dibagikan ke penolong.

---

## 6. Kontak darurat

### GET `/kontak-darurat` 🔒

**200**: hanya kontak milik user yang login.
```json
[{"id": 2, "user_id": 2, "nama_kontak": "Ibu Sari", "hubungan": "Ibu", "nomor_telepon": "0813000002", "bagikan_saat_darurat": true, "created_at": "...", "updated_at": "..."}]
```

### POST `/kontak-darurat` 🔒

| Field | Aturan |
|---|---|
| `nama_kontak` | wajib, maks. 100 |
| `hubungan` | wajib, maks. 50 |
| `nomor_telepon` | wajib, maks. 20 |
| `bagikan_saat_darurat` | opsional, `true`/`false`, default `true` |

```json
{"nama_kontak": "Om Joko", "hubungan": "Paman", "nomor_telepon": "081399990000"}
```

**201**: `{"id": 6, "user_id": 2, "nama_kontak": "Om Joko", "hubungan": "Paman", "nomor_telepon": "081399990000", "bagikan_saat_darurat": true, "created_at": "...", "updated_at": "..."}`

### PUT `/kontak-darurat/{id}` 🔒

Field sama dengan POST, tetapi semuanya opsional. Contoh: `{"bagikan_saat_darurat": false}` → **200** berisi kontak yang sudah diperbarui.

### DELETE `/kontak-darurat/{id}` 🔒

**204**: tanpa isi.

> Kontak milik orang lain dibalas **404 "Data tidak ditemukan."**, seolah-olah kontak itu tidak ada.

---

## 7. SOS dan penolong

### Alur status

```
Permintaan:  diminta ──► penolong_menuju ──► selesai
                 └──────────────┴──────────► dibatalkan   (oleh korban, selama masih aktif)

Respon:      menuju ──► tiba ──► selesai                 (tidak boleh mundur)
```

"Aktif" artinya status `diminta` atau `penolong_menuju`. Saat permintaan `selesai` **atau** `dibatalkan`, semua respon otomatis menjadi `selesai`.

### POST `/permintaan` 🔒 (tombol SOS)

| Field | Aturan |
|---|---|
| `kategori_id` | wajib, `id` dari `/kategori-darurat` |
| `latitude` | wajib, -90 sampai 90 |
| `longitude` | wajib, -180 sampai 180 |
| `catatan_singkat` | opsional, maks. 500 |

```json
{"kategori_id": 2, "latitude": -7.6865, "longitude": 110.4161, "catatan_singkat": "Sesak napas di lab"}
```

**201**:
```json
{
  "id": 7, "user_id": 5, "kategori_id": 2,
  "latitude": -7.6865, "longitude": 110.4161, "catatan_singkat": "Sesak napas di lab",
  "status": "diminta", "waktu_mulai": "2026-12-10T15:40:47.000000Z", "waktu_selesai": null,
  "created_at": "2026-12-10T15:40:47.000000Z", "updated_at": "2026-12-10T15:40:47.000000Z",
  "kategori": {"id": 2, "nama_kategori": "Sesak Napas", "ikon": "ico_sesak.svg"}
}
```

| Kode | Kapan |
|---|---|
| 409 | "Anda masih memiliki permintaan bantuan yang aktif." Satu user hanya boleh punya satu SOS aktif. Simpan `id` dari balasan 201 supaya halaman SOS bisa dibuka lagi |
| 422 | contoh: "Kategori darurat yang dipilih tidak tersedia.", "Latitude harus bernilai antara -90 dan 90." |

### GET `/permintaan/sekitar?lat=&lng=&radius=` 🔒 (peta calon penolong)

| Query | Aturan |
|---|---|
| `lat`, `lng` | wajib, posisi calon penolong |
| `radius` | opsional, dalam meter, default 5000, maks. 20000 |

Hanya menampilkan permintaan **aktif** yang **bukan milik sendiri**, urut dari yang terdekat (maks. 50). Nama, telepon, dan catatan korban **tidak** ikut dikirim.

Contoh `GET /permintaan/sekitar?lat=-7.6881&lng=110.4142&radius=300` → **200** (dipotong):
```json
[
  {"id": 6, "kategori_id": 2, "latitude": -7.6877, "longitude": 110.4139, "status": "penolong_menuju", "waktu_mulai": "2026-12-07T00:45:00.000000Z", "jarak_meter": 55.417987213264915, "kategori": {"id": 2, "nama_kategori": "Sesak Napas", "ikon": "ico_sesak.svg"}},
  {"id": 7, "kategori_id": 2, "latitude": -7.6865, "longitude": 110.4161, "status": "diminta", "waktu_mulai": "2026-12-10T15:40:47.000000Z", "jarak_meter": 274.7528230337053, "kategori": {"id": 2, "nama_kategori": "Sesak Napas", "ikon": "ico_sesak.svg"}}
]
```

`jarak_meter` adalah angka desimal. Bulatkan sendiri untuk ditampilkan, misalnya `Math.round(jarak_meter) + " m"`.

### GET `/permintaan/{id}` 🔒

Untuk korban dan penolongnya. Isinya permintaan lengkap, `kategori`, dan daftar `respon` beserta nama penolong. **200**:
```json
{
  "id": 7, "user_id": 5, "kategori_id": 2, "latitude": -7.6865, "longitude": 110.4161,
  "catatan_singkat": "Sesak napas di lab", "status": "penolong_menuju",
  "waktu_mulai": "2026-12-10T15:40:47.000000Z", "waktu_selesai": null,
  "created_at": "...", "updated_at": "...",
  "kategori": {"id": 2, "nama_kategori": "Sesak Napas", "ikon": "ico_sesak.svg"},
  "respon": [
    {"id": 9, "permintaan_id": 7, "penolong_id": 2, "latitude_penolong": -7.6881, "longitude_penolong": 110.4142, "status_respon": "menuju", "created_at": "...", "updated_at": "...", "penolong": {"id": 2, "name": "Aufaa"}}
  ]
}
```

**403** "Anda tidak berhak melihat permintaan ini." · **404** "Data tidak ditemukan."

Endpoint ini juga bisa dipakai untuk **polling** (misalnya setiap 5 detik) kalau koneksi realtime terputus.

### GET `/permintaan/aktif` 🔒 (memulihkan layar SOS)

SOS aktif (`diminta` atau `penolong_menuju`) milik user yang login. Panggil saat aplikasi dibuka atau setelah refresh, untuk menentukan apakah layar SOS perlu ditampilkan lagi.

**200**: bentuknya sama persis dengan `GET /permintaan/{id}` (dengan `kategori` dan `respon`).
**404** `{"message": "Tidak ada permintaan aktif."}`: ini kondisi **normal** (user sedang tidak SOS), jangan ditampilkan sebagai error.

> Hanya untuk SOS milik sendiri. Penolong yang sedang membantu orang lain tetap mendapat 404; simpan `permintaan_id` dari balasan `POST /permintaan/{id}/respon` untuk memulihkan layarnya.

### POST `/permintaan/{id}/batal` 🔒 (korban)

Tanpa body. **200**: permintaan dengan `"status": "dibatalkan"` dan `waktu_selesai` terisi.
**403** "Bukan permintaan Anda." · **409** "Permintaan ini sudah tidak aktif."

### POST `/permintaan/{id}/selesai` 🔒 (korban atau penolong)

Boleh ditekan **korban** atau **penolong yang sudah merespons**, karena korban yang pingsan tidak bisa menutup SOS sendiri. Satu penolong mana pun sudah cukup untuk menutup SOS.

Tanpa body. **200**: permintaan dengan `"status": "selesai"`, `waktu_selesai` terisi, dan array `respon` yang semuanya `"status_respon": "selesai"`.
**403** "Anda tidak terlibat dalam permintaan ini." · **409** "Permintaan ini sudah tidak aktif." (misalnya pihak lain sudah lebih dulu menekan selesai)

### POST `/permintaan/{id}/respon` 🔒 (tombol "Saya bantu")

```json
{"latitude_penolong": -7.6881, "longitude_penolong": 110.4142}
```

**201**:
```json
{"id": 9, "permintaan_id": 7, "penolong_id": 2, "latitude_penolong": -7.6881, "longitude_penolong": 110.4142, "status_respon": "menuju", "created_at": "...", "updated_at": "..."}
```

Simpan `id` respon ini untuk `PATCH /respon/{id}`. Kalau status permintaan masih `diminta`, statusnya otomatis berubah menjadi `penolong_menuju`.

| Kode | Kapan |
|---|---|
| 403 | "Anda tidak bisa merespons permintaan sendiri." |
| 409 | "Anda sudah merespons permintaan ini." atau "Permintaan ini sudah tidak aktif." |

### PATCH `/respon/{id}` 🔒 (penolong memperbarui posisi/status)

Semua field opsional: `latitude_penolong`, `longitude_penolong`, `status_respon` (`menuju`/`tiba`/`selesai`, **hanya boleh maju**).

```json
{"status_respon": "tiba", "latitude_penolong": -7.6866, "longitude_penolong": 110.416}
```

**200**: respon yang sudah diperbarui.

| Kode | Kapan |
|---|---|
| 403 | "Bukan respon Anda." |
| 409 | "Permintaan ini sudah tidak aktif." Setelah selesai/dibatalkan, hentikan pengiriman lokasi |
| 422 | "Status tidak boleh mundur dari tiba ke menuju." |

### GET `/permintaan/{id}/profil-korban` 🔒

Data medis korban untuk penolong. Hanya bisa dibuka oleh penolong **yang sudah merespons**, dan **selama permintaan masih aktif**. Isinya sudah disaring sesuai saklar `bagikan_*` milik korban.

**200** (contoh korban Tahta: hanya golongan darah dan riwayat penyakit yang diizinkan):
```json
{
  "nama": "Tahta",
  "no_telepon": "0812000005",
  "profil": {"golongan_darah": "O", "riwayat_penyakit": "Alergi dingin"},
  "kontak_darurat": [{"nama_kontak": "Pak Hendra", "hubungan": "Paman", "nomor_telepon": "0813000005"}]
}
```

- `no_telepon` korban selalu ikut, supaya penolong bisa menelepon korban.
- Kunci di `profil` hanya muncul kalau diizinkan korban. Kemungkinan kuncinya: `golongan_darah`, `alergi`, `riwayat_penyakit`, `obat_rutin`, `dokumen_medis_path`. Jangan berasumsi semua kunci ada.
- `profil` bernilai `null` kalau korban belum mengisi profil kesehatan.
- `kontak_darurat` hanya berisi kontak dengan `bagikan_saat_darurat = true`.

**403** "Anda tidak sedang menangani permintaan ini.": belum merespons, atau permintaan sudah selesai/dibatalkan.

---

## 8. Realtime (Laravel Echo + Reverb)

`frontend/src/services/echo.js` sudah menyiapkan koneksi dan otorisasi channel privat lewat `POST /api/broadcasting/auth` dengan token Sanctum.

> **Nama event di Echo harus diawali titik** (`.permintaan.dibuat`), karena server memakai nama event kustom.

### Channel

| Channel | Jenis | Di Echo | Siapa yang boleh |
|---|---|---|---|
| `darurat` | privat | `echo.private('darurat')` | semua user yang login (tamu ditolak 401) |
| `permintaan.{id}` | privat | `echo.private(\`permintaan.${id}\`)` | korban dan penolong yang sudah merespons permintaan itu |

### Event

| Event | Channel | Kapan |
|---|---|---|
| `.permintaan.dibuat` | `darurat` | ada SOS baru |
| `.permintaan.status` | `darurat` dan `permintaan.{id}` | status berubah ke `penolong_menuju`, `selesai`, atau `dibatalkan` |
| `.respon.diperbarui` | `permintaan.{id}` | penolong baru merespons, atau penolong memperbarui posisi/status |

Contoh isi. Nama field sama dengan balasan REST (`nama_kategori`, `name`), jadi komponen yang sama bisa dipakai untuk data REST dan event:

```json
// .permintaan.dibuat (tanpa nama, telepon, maupun catatan korban)
{"id": 7, "kategori": {"nama_kategori": "Sesak Napas", "ikon": "ico_sesak.svg"}, "latitude": -7.6865, "longitude": 110.4161, "status": "diminta", "waktu_mulai": "2026-12-10T15:35:33.000000Z", "socket": null}

// .permintaan.status
{"id": 7, "status": "selesai", "waktu_selesai": "2026-12-10T15:35:34.000000Z", "socket": null}

// .respon.diperbarui
{"id": 9, "penolong": {"id": 2, "name": "Aufaa"}, "latitude_penolong": -7.6866, "longitude_penolong": 110.416, "status_respon": "tiba", "socket": null}
```

`socket` adalah field bawaan Laravel dan bisa diabaikan.

- `.permintaan.dibuat` dikirim ke **semua** user yang login, tanpa disaring jarak, termasuk ke korban sendiri. Frontend yang menghitung jarak dan hanya menampilkan SOS dalam radius pengaturan user.
- Karena `darurat` sekarang privat, berlangganan hanya bisa **setelah login**. Panggil `resetEcho()` saat login dan logout.

### Contoh pemakaian

```js
// Peta calon penolong: tambah pin saat ada SOS baru, hapus pin saat tidak aktif lagi
echo.private('darurat')
  .listen('.permintaan.dibuat', (e) => tambahPin(e))
  .listen('.permintaan.status', (e) => {
    if (e.status === 'selesai' || e.status === 'dibatalkan') hapusPin(e.id)
  })

// Halaman SOS (korban) / halaman menuju korban (penolong)
echo.private(`permintaan.${id}`)
  .listen('.respon.diperbarui', (e) => geserPinPenolong(e.penolong.id, e.latitude_penolong, e.longitude_penolong))
  .listen('.permintaan.status', (e) => perbaruiStatus(e.status))
```

> **Realtime bersifat tambahan.** Kalau server Reverb mati, SOS tetap tersimpan (balasan tetap 201), tetapi event tidak terkirim. Siapkan polling ke `GET /permintaan/{id}` atau `GET /permintaan/sekitar` sebagai cadangan.

---

## 9. Akun demo

> ⚠️ **Hanya untuk lokal dan demo.** Akun ini dibuat oleh `DemoSeeder`, yang hanya berjalan di environment `local`/`testing`.

Password semua akun: **`password123`**

| Email | Role | Kondisi di data demo |
|---|---|---|
| `hanafi@carelink.id` | user | punya SOS aktif (id 6), jadi SOS baru dibalas 409 |
| `aufaa@carelink.id` | user | tidak punya SOS aktif, cocok untuk mencoba sebagai penolong |
| `zenifen@carelink.id` | user | punya SOS aktif (id 3) |
| `dzakki@carelink.id` | user | punya SOS aktif (id 4, `diminta`) |
| `tahta@carelink.id` | user | tidak punya SOS aktif, cocok untuk mencoba sebagai korban |
| `fajar@carelink.id` | user | **belum punya profil kesehatan** (GET profil → 404) |
| `admin@carelink.id` | admin | |

Data demo bisa dikembalikan ke kondisi awal dengan `php artisan migrate:fresh --seed`.

---

## 10. Catatan integrasi

1. **Register wajib mengirim `no_telepon`.** Formulir Register perlu kolom nomor telepon, dan nama field yang dikirim harus `name`, `email`, `password`, `no_telepon`.
2. **Profil kesehatan yang belum ada dibalas 404** ("Profil kesehatan belum diisi."), bukan objek kosong. Tangkap kode ini untuk mengarahkan user ke halaman isi profil.
3. **401 di endpoint mana pun berarti token sudah tidak berlaku.** Hapus token, lalu arahkan user ke Login.
4. **Boolean dan angka sudah bertipe asli.** Saklar seperti `izin_lokasi` dan `bagikan_*` berupa `true`/`false` (bukan `1`/`0`), dan koordinat berupa angka. Kirim balik dengan tipe yang sama.
5. **Waktu dalam UTC** (format ISO 8601, akhiran `Z`). Ubah ke WIB di frontend, misalnya `new Date(waktu).toLocaleString('id-ID')`.
6. **Satu SOS aktif per user.** Setelah 201, simpan `id` permintaan. Kalau menerima 409, arahkan user ke halaman SOS yang masih aktif.
7. **`/permintaan/sekitar` tidak menampilkan nama korban.** Nama dan data medis baru tersedia setelah menekan "Saya bantu", lewat `/permintaan/{id}/profil-korban`.
8. **Hentikan pengiriman lokasi penolong** saat menerima event `.permintaan.status` dengan status `selesai`/`dibatalkan`, atau saat `PATCH /respon/{id}` dibalas 409.
