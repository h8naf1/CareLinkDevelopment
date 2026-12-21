# CareLink

Aplikasi bantuan kesehatan darurat berbasis lokasi, dikerjakan oleh Tim "Aku Mah Masih Pemula" (Informatika UII).
Arsitekturnya microservices dengan 9 kontainer Docker di jaringan `carelink-net`.

## Struktur repo

```text
CareLink/
├── docker-compose.yml          # 9 kontainer + 3 named volume
├── .env.example                # template variabel Docker (salin ke .env)
├── gateway/                    # Nginx api-gateway + build frontend
├── frontend/                   # React (.jsx) + Vite + Tailwind + Leaflet
├── services/
│   ├── core-service/           # Laravel 13 REST API + Sanctum + Reverb + MinIO
│   └── ai-faskes-service/      # PHP 8.4 REST API: panduan P3K + faskes
├── infra/minio/                # MinIO dibangun dari source resmi
└── scripts/uji-sjk.ps1         # Uji 4 skenario docker stop (SJK)
```

## Menjalankan di laptop (cukup Git + Docker Desktop)

```powershell
Copy-Item .env.example .env
```

1. Isi semua nilai `ganti_...` di `.env`.
2. Isi `APP_KEY` dengan hasil `php artisan key:generate --show` (dijalankan dari `services/core-service`).
3. Nyalakan semua kontainer:

```powershell
docker compose up -d --build
```

Build pertama butuh beberapa menit karena MinIO dibangun dari source.

| Alamat | Isi |
| :--- | :--- |
| http://localhost:8080 | Web CareLink (lewat api-gateway) |
| http://localhost:8080/api/health | Status core-service |
| http://localhost:8080/api/assistant/health | Status ai-faskes-service |
| http://localhost:9001 | MinIO Console |
| http://localhost:8081 | phpMyAdmin, setelah `docker compose --profile tools up -d phpmyadmin` |

## 9 kontainer

| Kontainer | Port internal | Peran |
| :--- | :---: | :--- |
| `cloudflared` | - | Tunnel HTTPS publik (profil `tunnel`, untuk production) |
| `api-gateway` | 80 | Nginx: frontend statis + routing API + WebSocket |
| `core-service` | 8000 | Laravel REST API |
| `realtime-geo-service` | 8080 | Laravel Reverb (WebSocket) |
| `scheduler` | - | Petugas jadwal Laravel (`schedule:work`): menutup SOS basi tiap 15 menit |
| `ai-faskes-service` | 3000 | Panduan P3K AI + faskes terdekat |
| `db-core` | 3306 | MySQL 8.0 (volume `db_core_data`) |
| `db-assistant` | 3306 | MySQL 8.0, tabel `panduan_ai` (volume `db_assistant_data`) |
| `minio` | 9000/9001 | Object storage S3 (volume `minio_data`) |

## Uji SJK (fault isolation & persistence)

```powershell
powershell -ExecutionPolicy Bypass -File scripts\uji-sjk.ps1
```

Script ini menjalankan `docker stop core-service`, `db-core`, dan `minio` bergantian, lalu `docker start` ulang.
Setiap langkah dicek: halaman Panduan 119 tetap terbuka, service lain tetap hidup, dan data MySQL maupun MinIO tidak hilang.

## Stack yang tidak dipakai

Inertia.js, TypeScript, Laravel Wayfinder, Vite-Plus, Laravel Sail, Next.js, dan Fortify 2FA/Passkeys.
