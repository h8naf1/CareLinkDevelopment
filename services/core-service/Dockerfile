# =========================================================
# core-service (Laravel 13 REST API) - PHP 8.4 + Apache
# Image yang sama juga dipakai kontainer realtime-geo-service
# dengan command: php artisan reverb:start
# =========================================================
FROM php:8.4-apache

# 1. Paket sistem + ekstensi PHP yang dibutuhkan Laravel
RUN apt-get update && apt-get install -y --no-install-recommends \
        git unzip libzip-dev libpng-dev libjpeg62-turbo-dev libfreetype6-dev libonig-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j"$(nproc)" pdo_mysql pcntl gd mbstring zip \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

# 2. Apache: document root ke public/ dan aktifkan mod_rewrite (.htaccess Laravel)
ENV APACHE_DOCUMENT_ROOT=/var/www/html/public
RUN sed -ri 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf \
    && sed -ri 's!/var/www/!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/apache2.conf /etc/apache2/conf-available/*.conf \
    && a2enmod rewrite \
    && sed -ri 's/^Listen 80$/Listen 8000/' /etc/apache2/ports.conf \
    && sed -ri 's/<VirtualHost \*:80>/<VirtualHost *:8000>/' /etc/apache2/sites-available/000-default.conf

# 3. Composer
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

# 4. Install dependensi dulu (cache layer Docker lebih awet)
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-interaction --no-scripts --no-autoloader --prefer-dist

# 5. Salin kode aplikasi lalu buat autoloader
COPY . .
RUN composer dump-autoload --optimize --no-dev \
    && php artisan package:discover --ansi \
    && chown -R www-data:www-data storage bootstrap/cache \
    && sed -i 's/\r$//' docker-entrypoint.sh && chmod +x docker-entrypoint.sh

# Port sesuai blueprint: core-service:8000 (realtime-geo-service memakai 8080)
EXPOSE 8000 8080

ENTRYPOINT ["/var/www/html/docker-entrypoint.sh"]
CMD ["apache2-foreground"]
