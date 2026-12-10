# Kontrak API CareLink

> Status: **DRAF v0.1** (10 Des 2026), disusun oleh System Architect.
> Perlu review Aufaa (backend), Dzakki (frontend), dan Tahta (QA) lewat PR sebelum berlaku.
> Sumber: skema tim `carelink_core` + `carelink_assistant`, kode frontend dan ai-faskes-service di repo (commit e43ed09).

Kontrak ini adalah "buku menu" antara frontend dan backend. Backend wajib membalas **persis** seperti yang tertulis di sini. Kalau ada yang perlu diubah, ubah file ini dulu lewat PR, baru kodenya.

---

## 0. Aturan umum

| Hal | Aturan |
| :--- | :--- |
| Alamat dasar | `http://localhost:8080/api` (lokal), `https://<domain>/api` (server). Semua lewat api-gateway. |
| Format | JSON. Frontend selalu mengirim header `Accept: application/json`. |
| Login | Token Sanctum: header `Authorization: Bearer <token>`. Endpoint bertanda 🔒 wajib login. |
| Bentuk sukses | Isi utama di dalam `data`. Info tambahan (mis. `disclaimer`) boleh di luar `data`. |
| Bentuk error | Format bawaan Laravel: `{ "message": "...", "errors": { "field": ["pesan"] } }` (`errors` hanya untuk 422). |
| Nama field | `snake_case`, bahasa Indonesia mengikuti nama kolom tabel (kecuali `name`, `email`, `password` bawaan Laravel). |
| Tanggal | ISO 8601 dengan zona waktu, mis. `2026-12-10T21:45:00+07:00`. |
| Koordinat | Angka desimal (bukan string). `latitude` -90..90, `longitude` -180..180. |
| Boolean | `true`/`false` (bukan 0/1), walaupun di database `TINYINT(1)`. |

### Kode status

| Kode | Arti | Contoh |
| :---: | :--- | :--- |
| 200 | Berhasil | Ambil profil |
| 201 | Berhasil dibuat | SOS terkirim |
| 204 | Berhasil, tanpa isi | Logout, hapus kontak |
| 401 | Belum login / token salah | Tanpa header Authorization |
| 403 | Login, tapi tidak berhak | Membatalkan SOS milik orang lain |
| 404 | Data tidak ada | `/permintaan-bantuan/999` |
| 409 | Bentrok dengan kondisi sekarang | SOS saat masih punya SOS aktif |
| 422 | Input salah | `latitude` kosong |
| 503 | Service sedang mati | Dibalas api-gateway saat kontainer mati |

---

## 1. Prioritas pengerjaan

| Prioritas | Endpoint | Alasan |
| :---: | :--- | :--- |
| **P1 (wajib demo)** | Auth, kategori, update lokasi, SOS, permintaan sekitar, respon penolong, batal/selesai, realtime, panduan P3K, faskes | Alur inti demo expo |
| P2 | Profil kesehatan (+ versi yang dibagikan ke penolong), kontak darurat, pengaturan izin | Fitur pendukung |
| P3 | Foto profil, dokumen medis (MinIO), web push | Kalau sempat |

---

## 2. Autentikasi (core-service)

### P1 · `POST /register`
Kirim:
```json
{ "name": "Rina Putri", "email": "rina@mail.com", "no_telepon": "081234567890",
  "password": "rahasia123", "password_confirmation": "rahasia123" }
```
Aturan: semua wajib; `email` unik; `password` min 8 karakter dan sama dengan konfirmasi; `no_telepon` 10–20 digit.

Balasan **201**:
```json
{ "data": { "token": "1|abc...", "user": { "id": 1, "name": "Rina Putri", "email": "rina@mail.com", "no_telepon": "081234567890", "izin_lokasi": false, "izin_notifikasi": false, "tampilkan_pin": true, "foto_profil_url": null } } }
```
Error **422**: email sudah dipakai, password kurang dari 8, dst.

### P1 · `POST /login`
Kirim: `{ "email": "rina@mail.com", "password": "rahasia123" }`
Balasan **200**: sama dengan register (`data.token` + `data.user`).
Error **422**: `{ "message": "Email atau kata sandi salah.", "errors": { "email": ["Email atau kata sandi salah."] } }`

### P1 · `POST /logout` 🔒
Menghapus token yang sedang dipakai. Balasan **204**.

### P1 · `GET /user` 🔒
Balasan **200**: `{ "data": <objek user seperti di atas> }`
(Route ini sudah ada di `routes/api.php`; ubah supaya dibungkus `data` lewat `UserResource`.)

---

## 3. Pengguna: lokasi dan pengaturan (core-service)

### P1 · `PATCH /user/lokasi` 🔒
Dipanggil frontend saat aplikasi dibuka dan berkala (usul: tiap 60 detik) selama izin lokasi aktif. Dipakai untuk mencari penolong terdekat.
Kirim: `{ "latitude": -7.6870, "longitude": 110.4120 }`
Balasan **200**: `{ "data": { "latitude": -7.687, "longitude": 110.412, "updated_at": "2026-12-10T21:45:00+07:00" } }`

### P2 · `PATCH /user/pengaturan` 🔒
Kirim (boleh sebagian): `{ "izin_lokasi": true, "izin_notifikasi": true, "tampilkan_pin": false }`
Balasan **200**: `{ "data": <objek user> }`
Aturan bisnis: user dengan `izin_lokasi = false` **tidak** ikut dicari sebagai penolong.

---

## 4. Kategori darurat (core-service)

### P1 · `GET /kategori-darurat`
Tidak perlu login (dipakai juga di halaman darurat cadangan).
Balasan **200**:
```json
{ "data": [
  { "id": 1, "nama_kategori": "Pingsan", "ikon": "ico_pingsan.svg", "deskripsi": "Penurunan kesadaran mendadak" },
  { "id": 5, "nama_kategori": "Pendarahan", "ikon": "ico_darah.svg", "deskripsi": "Luka terbuka dengan pendarahan aktif" }
] }
```
Isi awal dari seeder: Pingsan, Sesak Napas, Kecelakaan, Kejang, Pendarahan, Luka Bakar, Lainnya.

---

## 5. Permintaan bantuan / SOS (core-service)

Status `permintaan_bantuan.status`: `diminta` → `penolong_menuju` → `selesai`, atau `dibatalkan` kapan saja sebelum selesai.

### Objek `PermintaanBantuan`
```json
{
  "id": 12,
  "status": "diminta",
  "latitude": -7.687,
  "longitude": 110.412,
  "catatan_singkat": "Pingsan di depan gedung FTI",
  "kategori": { "id": 1, "nama_kategori": "Pingsan", "ikon": "ico_pingsan.svg" },
  "peminta": { "id": 1, "name": "Rina Putri" },
  "jarak_km": 0.42,
  "jumlah_penolong": 0,
  "waktu_mulai": "2026-12-10T21:45:00+07:00",
  "waktu_selesai": null
}
```
`jarak_km` hanya muncul di endpoint "sekitar" (jarak dari posisi penolong). Nomor telepon peminta **tidak** ikut, kecuali di endpoint detail untuk penolong yang sudah merespons.

### P1 · `POST /permintaan-bantuan` 🔒 (tombol SOS)
Kirim:
```json
{ "kategori_id": 1, "latitude": -7.6870, "longitude": 110.4120, "catatan_singkat": "Pingsan di depan gedung FTI" }
```
Aturan: `kategori_id` wajib dan ada di tabel; `latitude`/`longitude` wajib; `catatan_singkat` opsional, maks 500 karakter.
Balasan **201**: `{ "data": <PermintaanBantuan> }`
Error **409**: `{ "message": "Kamu masih punya permintaan bantuan yang aktif." }` (satu user hanya boleh 1 permintaan berstatus `diminta`/`penolong_menuju`).
Efek samping: `waktu_mulai = now()`, lalu kirim event realtime `permintaan.dibuat` ke penolong dalam radius (lihat bagian 9).

### P1 · `GET /permintaan-bantuan/aktif` 🔒
Permintaan aktif milik user yang login (untuk memulihkan layar setelah refresh).
Balasan **200**: `{ "data": <PermintaanBantuan> }` atau `{ "data": null }` kalau tidak ada.

### P1 · `GET /permintaan-bantuan/sekitar?radius=2000` 🔒
Untuk calon penolong: permintaan berstatus `diminta`/`penolong_menuju` dalam radius dari lokasi terakhir user (`users.latitude/longitude`), urut terdekat, tanpa permintaan milik sendiri.
`radius` dalam meter, opsional, default **2000**, 500–10000.
Balasan **200**: `{ "data": [ <PermintaanBantuan>, ... ] }`
Error **422**: `{ "message": "Lokasi kamu belum diketahui. Aktifkan izin lokasi." }` kalau lokasi user masih null.

### P1 · `GET /permintaan-bantuan/{id}` 🔒
Hanya boleh untuk **peminta** atau **penolong yang sudah merespons** (selain itu 403).
Balasan **200**:
```json
{ "data": {
  "...": "semua field PermintaanBantuan",
  "peminta": { "id": 1, "name": "Rina Putri", "no_telepon": "081234567890" },
  "penolong": [
    { "id": 3, "name": "Doni", "status_respon": "menuju", "latitude_penolong": -7.689, "longitude_penolong": 110.415, "updated_at": "2026-12-10T21:47:00+07:00" }
  ]
} }
```

### P1 · `PATCH /permintaan-bantuan/{id}/batal` 🔒
Hanya peminta, hanya saat status `diminta`/`penolong_menuju`.
Balasan **200**: `{ "data": <PermintaanBantuan dengan status "dibatalkan"> }`
Error **403** bukan pemilik; **409** status sudah `selesai`/`dibatalkan`.
Efek samping: event `permintaan.status`.

### P1 · `PATCH /permintaan-bantuan/{id}/selesai` 🔒
Peminta atau penolong yang merespons. Mengisi `waktu_selesai`, status jadi `selesai`, semua respon jadi `selesai`.
Balasan **200** / error **403**, **409** seperti di atas. Efek samping: event `permintaan.status`.

---

## 6. Respon penolong (core-service)

Status `respon_penolong.status_respon`: `menuju` → `tiba` → `selesai`.

### P1 · `POST /permintaan-bantuan/{id}/respon` 🔒 ("Saya akan membantu")
Kirim: `{ "latitude_penolong": -7.6890, "longitude_penolong": 110.4150 }`
Balasan **201**:
```json
{ "data": { "id": 5, "permintaan_id": 12, "penolong": { "id": 3, "name": "Doni" }, "status_respon": "menuju", "latitude_penolong": -7.689, "longitude_penolong": 110.415, "updated_at": "2026-12-10T21:47:00+07:00" } }
```
Error **403** merespons permintaan sendiri; **409** sudah pernah merespons (UNIQUE `permintaan_id + penolong_id`) atau permintaan sudah `selesai`/`dibatalkan`.
Efek samping: kalau status permintaan masih `diminta`, ubah ke `penolong_menuju`; kirim event `respon.baru`.

### P1 · `PATCH /permintaan-bantuan/{id}/respon` 🔒 (update lokasi / status penolong)
Hanya penolong yang sudah merespons. Dipanggil berkala selama menuju (usul: tiap 10 detik) dan saat tiba.
Kirim (boleh sebagian): `{ "latitude_penolong": -7.6880, "longitude_penolong": 110.4135, "status_respon": "tiba" }`
`status_respon` hanya boleh maju (`menuju` → `tiba` → `selesai`).
Balasan **200**: `{ "data": <objek respon> }`
Efek samping: event `penolong.lokasi` (setiap update) dan `respon.status` (kalau status berubah).

---

## 7. Profil kesehatan dan kontak darurat (core-service) · P2

### `GET /profil-kesehatan` 🔒 dan `PUT /profil-kesehatan` 🔒
Satu user satu profil (dibuat otomatis kalau belum ada saat `PUT`).
Kirim / balasan **200**:
```json
{ "data": {
  "golongan_darah": "O+", "alergi": "Penisilin", "riwayat_penyakit": "Asma",
  "obat_rutin": "Salbutamol", "catatan_medis": null, "dokumen_medis_url": null,
  "bagikan_golongan_darah": true, "bagikan_alergi": true, "bagikan_riwayat_penyakit": false,
  "bagikan_obat_rutin": false, "bagikan_dokumen_medis": false
} }
```
`golongan_darah` salah satu: `A+ A- B+ B- AB+ AB- O+ O-` atau null.

### `GET /permintaan-bantuan/{id}/profil-peminta` 🔒
Hanya untuk penolong yang sudah merespons permintaan itu, dan hanya selama permintaan masih aktif.
Balasan **200**: hanya field yang `bagikan_* = true`; field lain **tidak dikirim sama sekali** (bukan null). Kontak darurat dengan `bagikan_saat_darurat = true` ikut di `kontak_darurat`.
```json
{ "data": { "golongan_darah": "O+", "alergi": "Penisilin",
  "kontak_darurat": [ { "nama_kontak": "Ibu", "hubungan": "Orang tua", "nomor_telepon": "0812..." } ] } }
```

### Kontak darurat 🔒
| Endpoint | Isi | Balasan |
| :--- | :--- | :--- |
| `GET /kontak-darurat` | - | 200 `{ "data": [ ... ] }` |
| `POST /kontak-darurat` | `{ "nama_kontak", "hubungan", "nomor_telepon", "bagikan_saat_darurat" }` | 201 `{ "data": { "id", ... } }` |
| `PUT /kontak-darurat/{id}` | sama dengan POST | 200 |
| `DELETE /kontak-darurat/{id}` | - | 204 |
Kontak milik user lain → 404 (jangan bocorkan bahwa datanya ada).

---

## 8. ai-faskes-service (sudah ada di repo)

Endpoint ini **sudah dibuat** di `services/ai-faskes-service/index.php`; kontrak ini hanya mencatat bentuknya. Semua tanpa login.

### P1 · `POST /assistant/guidance`
Kirim: `{ "id_permintaan": 12, "kategori_kondisi": "pingsan", "deskripsi": "tidak sadar 2 menit" }`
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

Koneksi lewat `frontend/src/services/echo.js`. Otorisasi channel privat: `POST /api/broadcasting/auth` dengan token Sanctum (backend perlu `Broadcast::routes(['middleware' => ['auth:sanctum']])`).

Semua event memakai `broadcastAs()` dengan nama di bawah, jadi frontend mendengarkan dengan titik di depan, mis. `.listen('.permintaan.dibuat', ...)`.

| Channel (privat) | Siapa boleh | Event | Isi (payload) | Kapan |
| :--- | :--- | :--- | :--- | :--- |
| `user.{id}` | user itu sendiri | `permintaan.dibuat` | `<PermintaanBantuan>` + `jarak_km` | SOS baru dalam radius 2 km dari lokasi terakhir user ini, `izin_lokasi = true` |
| `permintaan.{id}` | peminta + penolong yang merespons | `respon.baru` | objek respon | Ada penolong baru |
| `permintaan.{id}` | sama | `penolong.lokasi` | `{ penolong_id, latitude_penolong, longitude_penolong, updated_at }` | Setiap update lokasi penolong |
| `permintaan.{id}` | sama | `respon.status` | `{ penolong_id, status_respon }` | Penolong tiba / selesai |
| `permintaan.{id}` | sama | `permintaan.status` | `{ id, status, waktu_selesai }` | Dibatalkan / selesai |

Catatan: contoh di `echo.js` memakai channel publik `darurat`. Kontrak ini sengaja mengganti ke channel **privat** supaya lokasi orang yang minta tolong tidak bisa didengar siapa saja.

---

## 10. Hal yang perlu diputuskan tim (dibahas di PR)

1. **Format token login.** Kontrak memakai `data.token` (konsisten dengan aturan `data`). Kode `Login.jsx`/`Register.jsx` sekarang membaca `data.token` dari axios, jadi perlu diubah jadi `data.data.token`. Setuju?
2. **`no_telepon` wajib saat register** (kolom `NOT NULL`), tapi form `Register.jsx` belum punya isian ini. Tambah di form, atau jadikan kolomnya nullable?
3. **Nama kategori untuk panduan AI.** `Darurat.jsx` mengirim `kategori_kondisi: "perdarahan"` (dari `fallbackData.js`), sedangkan tabel memakai `"Pendarahan"`. Usul: frontend mengirim `nama_kategori` dari `GET /kategori-darurat` dalam huruf kecil, dan `fallback_p3k.json` menyesuaikan.
4. **Radius penolong**: 2 km cukup untuk demo di kampus?
5. **Interval update lokasi**: 60 detik (user biasa) dan 10 detik (penolong menuju) cukup?
6. **Web push** (`users.push_subscription`) masuk P3, atau dibuang saja untuk expo?
7. **Tipe `panduan_ai.id_permintaan`** `INT` vs `permintaan_bantuan.id` `BIGINT UNSIGNED`. Aman untuk demo, tapi sebaiknya disamakan jadi `BIGINT UNSIGNED`.
