#!/bin/sh
# =========================================================
# Entrypoint core-service & realtime-geo-service
# RUN_MIGRATIONS=true  -> jalankan migrasi + siapkan bucket MinIO
# (hanya di core-service, supaya tidak dobel dengan realtime-geo-service)
# Kegagalan migrasi TIDAK menghentikan kontainer (fault isolation).
# =========================================================
set -e

if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
    php artisan migrate --force --no-interaction \
        || echo "[core-service] Migrasi gagal (db-core belum siap?). Lanjut start tanpa migrasi."
    php artisan db:seed --class=KategoriDaruratSeeder --force \
        || echo "[core-service] Seeder kategori gagal. Lanjut start tanpa kategori."
    php artisan carelink:siapkan-bucket || true
fi

exec "$@"
