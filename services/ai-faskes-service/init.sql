-- =========================================================
-- CareLink db-assistant (MySQL 8.0) - 1 tabel: panduan_ai
-- Dijalankan OTOMATIS oleh kontainer db-assistant saat pertama kali
-- volume db_assistant_data dibuat (dipasang ke /docker-entrypoint-initdb.d/).
-- Database dipilih dari env MYSQL_DATABASE (carelink_assistant).
--
-- CATATAN: id_permintaan merujuk ke permintaan_bantuan.id di db-core,
-- TAPI tanpa FOREIGN KEY fisik karena beda kontainer/database.
-- Validasinya dijaga di level API.
-- Kolom final menunggu ERD dari Backend (Aufaa); sesuaikan bila berubah.
-- =========================================================

CREATE TABLE IF NOT EXISTS panduan_ai (
    id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
    id_permintaan    INT NOT NULL COMMENT 'Referensi logis ke db-core.permintaan_bantuan.id (tanpa FK fisik)',
    kategori_kondisi VARCHAR(100) NOT NULL,
    isi_panduan      TEXT NOT NULL,
    sumber           ENUM('ai', 'statis_fallback') NOT NULL DEFAULT 'statis_fallback',
    created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_panduan_ai_id_permintaan (id_permintaan)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
