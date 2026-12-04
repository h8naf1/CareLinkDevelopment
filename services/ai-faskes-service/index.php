<?php

declare(strict_types=1);

/*
|--------------------------------------------------------------------------
| CareLink ai-faskes-service (PHP 8.4 REST API ringan, port 3000)
|--------------------------------------------------------------------------
| Endpoint (bisa diakses dengan atau tanpa prefix /api/assistant):
|   GET  /health    -> status service + koneksi db-assistant
|   POST /guidance  -> panduan P3K awal (AI, fallback statis bila AI gagal)
|   GET  /faskes    -> faskes terdekat (Overpass, fallback data Yogyakarta)
|
| Prinsip fault isolation: kalau AI / Overpass / db-assistant mati,
| service TETAP menjawab memakai data cadangan + pintasan 119.
*/

const NOMOR_DARURAT = '119';
const DISCLAIMER = 'Panduan ini hanya pertolongan pertama, BUKAN pengganti tenaga medis. '
    .'Segera hubungi 119 atau bawa korban ke fasilitas kesehatan terdekat.';
const TIMEOUT_EKSTERNAL = 5; // detik, untuk AI & Overpass

// ---------------------------------------------------------------
// Helper umum
// ---------------------------------------------------------------

function env_value(string $key, string $default = ''): string
{
    $value = getenv($key);

    return ($value === false || $value === '') ? $default : $value;
}

/** @param array<string, mixed> $data */
function kirim_json(array $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/** @return array<string, mixed> */
function baca_json_file(string $nama): array
{
    $isi = @file_get_contents(__DIR__.'/'.$nama);
    $data = $isi === false ? null : json_decode($isi, true);

    return is_array($data) ? $data : [];
}

/** @return array<string, mixed> */
function body_json(): array
{
    $data = json_decode((string) file_get_contents('php://input'), true);

    return is_array($data) ? $data : [];
}

/**
 * Koneksi PDO ke db-assistant. Mengembalikan null (bukan error) bila DB mati.
 */
function db(): ?PDO
{
    static $pdo = null;
    static $sudahDicoba = false;

    if ($sudahDicoba) {
        return $pdo;
    }
    $sudahDicoba = true;

    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
        env_value('DB_HOST', 'db-assistant'),
        env_value('DB_PORT', '3306'),
        env_value('DB_DATABASE', 'carelink_assistant'),
    );

    try {
        $pdo = new PDO($dsn, env_value('DB_USERNAME', 'carelink'), env_value('DB_PASSWORD'), [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_TIMEOUT => 3,
        ]);
    } catch (Throwable $e) {
        error_log('[ai-faskes] db-assistant tidak bisa dihubungi: '.$e->getMessage());
        $pdo = null;
    }

    return $pdo;
}

/**
 * Request HTTP keluar dengan cURL + timeout. Mengembalikan null bila gagal.
 *
 * @param  array<int, string>  $headers
 * @return array<string, mixed>|null
 */
function http_post_json(string $url, string $body, array $headers): ?array
{
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $body,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => TIMEOUT_EKSTERNAL,
        CURLOPT_TIMEOUT => TIMEOUT_EKSTERNAL,
        CURLOPT_USERAGENT => 'CareLink-ai-faskes/1.0',
    ]);
    $respon = curl_exec($ch);
    $kode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if (! is_string($respon) || $kode < 200 || $kode >= 300) {
        return null;
    }
    $data = json_decode($respon, true);

    return is_array($data) ? $data : null;
}

// ---------------------------------------------------------------
// GET /health
// ---------------------------------------------------------------

function handle_health(): never
{
    $dbOk = false;
    $pdo = db();
    if ($pdo !== null) {
        try {
            $pdo->query('SELECT 1');
            $dbOk = true;
        } catch (Throwable) {
            $dbOk = false;
        }
    }

    kirim_json([
        'service' => 'ai-faskes-service',
        'status' => $dbOk ? 'ok' : 'degraded',
        'checks' => [
            'database' => $dbOk ? ['status' => 'ok'] : ['status' => 'down', 'message' => 'db-assistant tidak bisa dihubungi'],
            'ai' => ['status' => env_value('AI_API_KEY') !== '' ? 'configured' : 'fallback_only'],
        ],
        'time' => date(DATE_ATOM),
    ]);
}

// ---------------------------------------------------------------
// POST /guidance
// body: { "id_permintaan": 12, "kategori_kondisi": "perdarahan", "deskripsi": "..." }
// ---------------------------------------------------------------

function panduan_dari_ai(string $kategori, string $deskripsi): ?string
{
    $apiKey = env_value('AI_API_KEY');
    if ($apiKey === '') {
        return null;
    }

    $prompt = "Kamu asisten P3K berbahasa Indonesia. Berikan maksimal 6 langkah pertolongan pertama "
        ."yang aman, singkat, dan mudah dipahami orang awam untuk kondisi: {$kategori}. "
        ."Keterangan tambahan: {$deskripsi}. Jangan memberi diagnosis atau dosis obat. "
        .'Tulis sebagai daftar bernomor saja.';

    $provider = env_value('AI_PROVIDER', 'groq');

    if ($provider === 'gemini') {
        $model = env_value('AI_MODEL', 'gemini-2.5-flash');
        $data = http_post_json(
            "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent",
            (string) json_encode(['contents' => [['parts' => [['text' => $prompt]]]]]),
            ['Content-Type: application/json', 'x-goog-api-key: '.$apiKey],
        );
        $teks = $data['candidates'][0]['content']['parts'][0]['text'] ?? null;
    } else {
        $model = env_value('AI_MODEL', 'llama-3.3-70b-versatile');
        $data = http_post_json(
            'https://api.groq.com/openai/v1/chat/completions',
            (string) json_encode([
                'model' => $model,
                'messages' => [['role' => 'user', 'content' => $prompt]],
                'temperature' => 0.2,
            ]),
            ['Content-Type: application/json', 'Authorization: Bearer '.$apiKey],
        );
        $teks = $data['choices'][0]['message']['content'] ?? null;
    }

    return is_string($teks) && trim($teks) !== '' ? trim($teks) : null;
}

/** @return array{kategori: string, judul: string, langkah: array<int, string>} */
function panduan_statis(string $kategori): array
{
    $semua = baca_json_file('fallback_p3k.json');
    $kunci = array_key_exists($kategori, $semua) ? $kategori : 'umum';
    $item = $semua[$kunci] ?? ['judul' => 'Panduan umum', 'langkah' => ['Segera hubungi 119.']];

    return ['kategori' => $kunci, 'judul' => (string) $item['judul'], 'langkah' => array_values($item['langkah'])];
}

function simpan_panduan(int $idPermintaan, string $kategori, string $isi, string $sumber): ?int
{
    $pdo = db();
    if ($pdo === null) {
        return null;
    }
    try {
        $stmt = $pdo->prepare(
            'INSERT INTO panduan_ai (id_permintaan, kategori_kondisi, isi_panduan, sumber) VALUES (?, ?, ?, ?)'
        );
        $stmt->execute([$idPermintaan, $kategori, $isi, $sumber]);

        return (int) $pdo->lastInsertId();
    } catch (Throwable $e) {
        error_log('[ai-faskes] gagal simpan panduan_ai: '.$e->getMessage());

        return null;
    }
}

function handle_guidance(): never
{
    $body = body_json();
    $idPermintaan = filter_var($body['id_permintaan'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    $kategori = strtolower(trim((string) ($body['kategori_kondisi'] ?? '')));
    $deskripsi = mb_substr(trim((string) ($body['deskripsi'] ?? '')), 0, 500);

    $errors = [];
    if ($idPermintaan === false) {
        $errors['id_permintaan'] = 'Wajib bilangan bulat positif.';
    }
    if ($kategori === '' || mb_strlen($kategori) > 100) {
        $errors['kategori_kondisi'] = 'Wajib diisi, maksimal 100 karakter.';
    }
    if ($errors !== []) {
        kirim_json(['message' => 'Data tidak valid.', 'errors' => $errors], 422);
    }

    $teksAi = panduan_dari_ai($kategori, $deskripsi);

    if ($teksAi !== null) {
        $sumber = 'ai';
        $judul = 'Panduan P3K: '.$kategori;
        $langkah = array_values(array_filter(array_map('trim', explode("\n", $teksAi))));
        $isi = $teksAi;
    } else {
        $statis = panduan_statis($kategori);
        $sumber = 'statis_fallback';
        $judul = $statis['judul'];
        $langkah = $statis['langkah'];
        $isi = implode("\n", $langkah);
    }

    $idPanduan = simpan_panduan((int) $idPermintaan, $kategori, $isi, $sumber);

    kirim_json([
        'data' => [
            'id' => $idPanduan,
            'id_permintaan' => (int) $idPermintaan,
            'kategori_kondisi' => $kategori,
            'judul' => $judul,
            'langkah' => $langkah,
            'sumber' => $sumber,
            'tersimpan' => $idPanduan !== null,
        ],
        'disclaimer' => DISCLAIMER,
        'nomor_darurat' => NOMOR_DARURAT,
    ]);
}

// ---------------------------------------------------------------
// GET /faskes?lat=-7.78&lng=110.37&radius=5000
// ---------------------------------------------------------------

function jarak_km(float $lat1, float $lng1, float $lat2, float $lng2): float
{
    $r = 6371.0;
    $dLat = deg2rad($lat2 - $lat1);
    $dLng = deg2rad($lng2 - $lng1);
    $a = sin($dLat / 2) ** 2 + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;

    return round($r * 2 * atan2(sqrt($a), sqrt(1 - $a)), 2);
}

/** @return array<int, array<string, mixed>>|null */
function faskes_dari_overpass(float $lat, float $lng, int $radius): ?array
{
    $query = sprintf(
        '[out:json][timeout:%d];(node["amenity"~"hospital|clinic"](around:%d,%F,%F);'
        .'way["amenity"~"hospital|clinic"](around:%d,%F,%F););out center 30;',
        TIMEOUT_EKSTERNAL, $radius, $lat, $lng, $radius, $lat, $lng,
    );
    $data = http_post_json(
        env_value('OVERPASS_URL', 'https://overpass-api.de/api/interpreter'),
        http_build_query(['data' => $query]),
        ['Content-Type: application/x-www-form-urlencoded'],
    );
    if ($data === null || ! isset($data['elements']) || ! is_array($data['elements'])) {
        return null;
    }

    $hasil = [];
    foreach ($data['elements'] as $el) {
        $fLat = $el['lat'] ?? $el['center']['lat'] ?? null;
        $fLng = $el['lon'] ?? $el['center']['lon'] ?? null;
        $nama = $el['tags']['name'] ?? null;
        if ($fLat === null || $fLng === null || $nama === null) {
            continue;
        }
        $hasil[] = [
            'nama' => $nama,
            'jenis' => ($el['tags']['amenity'] ?? '') === 'hospital' ? 'rumah_sakit' : 'klinik_puskesmas',
            'latitude' => (float) $fLat,
            'longitude' => (float) $fLng,
            'alamat' => $el['tags']['addr:full'] ?? $el['tags']['addr:street'] ?? null,
        ];
    }

    return $hasil;
}

function handle_faskes(): never
{
    $lat = filter_var($_GET['lat'] ?? null, FILTER_VALIDATE_FLOAT);
    $lng = filter_var($_GET['lng'] ?? null, FILTER_VALIDATE_FLOAT);
    $radius = filter_var($_GET['radius'] ?? 5000, FILTER_VALIDATE_INT, ['options' => ['min_range' => 500, 'max_range' => 20000]]);

    if ($lat === false || $lng === false || $lat < -90 || $lat > 90 || $lng < -180 || $lng > 180) {
        kirim_json(['message' => 'Parameter lat & lng wajib berupa koordinat valid.'], 422);
    }
    if ($radius === false) {
        $radius = 5000;
    }

    $daftar = faskes_dari_overpass($lat, $lng, $radius);
    $sumber = 'overpass';

    if ($daftar === null || $daftar === []) {
        $daftar = baca_json_file('fallback_faskes.json')['faskes'] ?? [];
        $sumber = 'statis_fallback';
    }

    foreach ($daftar as &$f) {
        $f['jarak_km'] = jarak_km($lat, $lng, (float) $f['latitude'], (float) $f['longitude']);
        $f['google_maps_url'] = sprintf('https://www.google.com/maps/dir/?api=1&destination=%F,%F', $f['latitude'], $f['longitude']);
    }
    unset($f);
    usort($daftar, fn (array $a, array $b) => $a['jarak_km'] <=> $b['jarak_km']);

    kirim_json([
        'data' => array_slice($daftar, 0, 10),
        'sumber' => $sumber,
        'nomor_darurat' => NOMOR_DARURAT,
    ]);
}

// ---------------------------------------------------------------
// Router sederhana
// ---------------------------------------------------------------

$origin = env_value('CORS_ALLOWED_ORIGINS', 'http://localhost:5173,http://localhost:8080');
$asal = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($asal !== '' && in_array($asal, explode(',', $origin), true)) {
    header('Access-Control-Allow-Origin: '.$asal);
    header('Access-Control-Allow-Headers: Content-Type, Authorization');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = preg_replace('#^/api/assistant#', '', $path) ?: '/';
$path = rtrim($path, '/') ?: '/';

if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

try {
    match (true) {
        $method === 'GET' && $path === '/health' => handle_health(),
        $method === 'POST' && $path === '/guidance' => handle_guidance(),
        $method === 'GET' && $path === '/faskes' => handle_faskes(),
        default => kirim_json(['message' => 'Endpoint tidak ditemukan.'], 404),
    };
} catch (Throwable $e) {
    error_log('[ai-faskes] error: '.$e->getMessage());
    kirim_json([
        'message' => 'Terjadi kesalahan pada server. Hubungi 119 bila darurat.',
        'nomor_darurat' => NOMOR_DARURAT,
    ], 500);
}
