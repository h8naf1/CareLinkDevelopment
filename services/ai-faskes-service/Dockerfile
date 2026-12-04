# =========================================================
# ai-faskes-service - PHP 8.4 REST API ringan (port 3000)
# Server: PHP built-in server dengan index.php sebagai router
# =========================================================
FROM php:8.4-cli-alpine

# pdo_mysql untuk db-assistant. Ekstensi curl & mbstring sudah bawaan image resmi.
RUN docker-php-ext-install pdo_mysql

WORKDIR /app
COPY index.php fallback_p3k.json fallback_faskes.json ./

EXPOSE 3000

# Semua request diarahkan ke index.php (router)
CMD ["php", "-S", "0.0.0.0:3000", "index.php"]
