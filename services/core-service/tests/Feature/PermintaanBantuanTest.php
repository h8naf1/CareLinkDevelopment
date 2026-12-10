<?php

use App\Models\PermintaanBantuan;
use App\Models\ResponPenolong;
use App\Models\User;
use Database\Seeders\KategoriDaruratSeeder;
use Laravel\Sanctum\Sanctum;

beforeEach(fn () => $this->seed(KategoriDaruratSeeder::class));

// Posisi penolong (Aufaa di data demo).
const LAT_PENOLONG = -7.6881;
const LNG_PENOLONG = 110.4142;

test('GET /kategori-darurat publik dan terurut berdasarkan id', function () {
    $this->getJson('/api/kategori-darurat')
        ->assertOk()
        ->assertJsonCount(7)
        ->assertJsonPath('0.nama_kategori', 'Pingsan')
        ->assertJsonPath('6.nama_kategori', 'Lainnya');
});

test('SOS 201 dengan status diminta dan waktu_mulai terisi', function () {
    $korban = User::factory()->create();
    Sanctum::actingAs($korban);

    $this->postJson('/api/permintaan', ['kategori_id' => kategoriId('Sesak Napas'), 'latitude' => -7.6865, 'longitude' => 110.4161])
        ->assertCreated()
        ->assertJsonPath('user_id', $korban->id)
        ->assertJsonPath('status', 'diminta')
        ->assertJsonPath('kategori.nama_kategori', 'Sesak Napas')
        ->assertJsonPath('waktu_selesai', null)
        ->assertJsonStructure(['waktu_mulai']);
});

test('waktu_mulai sejalan dengan created_at (zona waktu UTC)', function () {
    $id = buatSos(User::factory()->create());
    $p = PermintaanBantuan::findOrFail($id);

    expect(abs($p->waktu_mulai->diffInSeconds($p->created_at)))->toBeLessThan(5);
});

test('SOS kedua saat masih punya permintaan aktif dibalas 409', function () {
    $korban = User::factory()->create();
    buatSos($korban);

    $this->postJson('/api/permintaan', ['kategori_id' => kategoriId(), 'latitude' => -7.6, 'longitude' => 110.4])
        ->assertStatus(409)
        ->assertExactJson(['message' => 'Anda masih memiliki permintaan bantuan yang aktif.']);
});

test('SOS dengan input tidak valid dibalas 422', function () {
    Sanctum::actingAs(User::factory()->create());

    $this->postJson('/api/permintaan', ['kategori_id' => 999999, 'latitude' => -100, 'longitude' => 200, 'catatan_singkat' => str_repeat('x', 501)])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['kategori_id', 'latitude', 'longitude', 'catatan_singkat']);
});

test('sekitar: hanya permintaan aktif orang lain, terurut dari yang terdekat, tanpa data pribadi', function () {
    $dekat = buatSos(User::factory()->create(), -7.6877, 110.4139);   // sekitar 55 m
    $sedang = buatSos(User::factory()->create(), -7.6865, 110.4161);  // sekitar 275 m
    $jauh = buatSos(User::factory()->create(), -7.6000, 110.4142);    // sekitar 9,8 km
    $batal = buatSos(User::factory()->create(), -7.6880, 110.4140);   // dekat, tetapi dibatalkan
    $this->postJson("/api/permintaan/{$batal}/batal")->assertOk();

    $penolong = User::factory()->create();
    $milikSendiri = buatSos($penolong, LAT_PENOLONG, LNG_PENOLONG);

    Sanctum::actingAs($penolong);
    $hasil = $this->getJson('/api/permintaan/sekitar?lat='.LAT_PENOLONG.'&lng='.LNG_PENOLONG)->assertOk();

    expect($hasil->json('*.id'))->toBe([$dekat, $sedang])
        ->not->toContain($milikSendiri)
        ->not->toContain($jauh)
        ->not->toContain($batal);
    expect($hasil->json('0.jarak_meter'))->toBeGreaterThan(40)->toBeLessThan(70);
    expect($hasil->json('1.jarak_meter'))->toBeGreaterThan(250)->toBeLessThan(300);
    expect(array_keys($hasil->json('0')))->not->toContain('user_id')->not->toContain('catatan_singkat');
});

test('sekitar menghormati radius', function () {
    $dekat = buatSos(User::factory()->create(), -7.6877, 110.4139);   // sekitar 55 m
    buatSos(User::factory()->create(), -7.6865, 110.4161);            // sekitar 275 m

    Sanctum::actingAs(User::factory()->create());

    $this->getJson('/api/permintaan/sekitar?lat='.LAT_PENOLONG.'&lng='.LNG_PENOLONG.'&radius=100')
        ->assertOk()->assertJsonCount(1)->assertJsonPath('0.id', $dekat);
    $this->getJson('/api/permintaan/sekitar?lat='.LAT_PENOLONG.'&lng='.LNG_PENOLONG.'&radius=50000')
        ->assertUnprocessable()->assertJsonValidationErrors('radius');
});

test('detail permintaan: korban dan penolong boleh, orang luar 403', function () {
    $korban = User::factory()->create();
    $penolong = User::factory()->create();
    $id = buatSos($korban);
    responSos($penolong, $id);

    Sanctum::actingAs($korban);
    $this->getJson("/api/permintaan/{$id}")->assertOk()->assertJsonPath('respon.0.penolong.id', $penolong->id);

    Sanctum::actingAs($penolong);
    $this->getJson("/api/permintaan/{$id}")->assertOk();

    Sanctum::actingAs(User::factory()->create());
    $this->getJson("/api/permintaan/{$id}")
        ->assertForbidden()
        ->assertExactJson(['message' => 'Anda tidak berhak melihat permintaan ini.']);
});

test('detail permintaan yang tidak ada 404 tanpa nama class', function () {
    Sanctum::actingAs(User::factory()->create());

    $this->getJson('/api/permintaan/999999')->assertNotFound()->assertExactJson(['message' => 'Data tidak ditemukan.']);
});

test('batal: hanya pemilik, hanya saat aktif, dan respon ikut selesai', function () {
    $korban = User::factory()->create();
    $penolong = User::factory()->create();
    $id = buatSos($korban);
    $responId = responSos($penolong, $id);

    $this->postJson("/api/permintaan/{$id}/batal")->assertForbidden();

    Sanctum::actingAs($korban);
    $this->postJson("/api/permintaan/{$id}/batal")
        ->assertOk()
        ->assertJsonPath('status', 'dibatalkan')
        ->assertJsonPath('waktu_selesai', fn ($v) => $v !== null);
    $this->postJson("/api/permintaan/{$id}/batal")->assertStatus(409);

    expect(ResponPenolong::findOrFail($responId)->status_respon)->toBe('selesai');
});

test('selesai oleh korban: hanya saat aktif, orang luar 403, dan semua respon ikut selesai', function () {
    $korban = User::factory()->create();
    $id = buatSos($korban);
    responSos(User::factory()->create(), $id);
    responSos(User::factory()->create(), $id);

    Sanctum::actingAs(User::factory()->create());
    $this->postJson("/api/permintaan/{$id}/selesai")
        ->assertForbidden()
        ->assertExactJson(['message' => 'Anda tidak terlibat dalam permintaan ini.']);

    Sanctum::actingAs($korban);
    $this->postJson("/api/permintaan/{$id}/selesai")
        ->assertOk()
        ->assertJsonPath('status', 'selesai')
        ->assertJsonPath('respon.0.status_respon', 'selesai')
        ->assertJsonPath('respon.1.status_respon', 'selesai');
    $this->postJson("/api/permintaan/{$id}/selesai")->assertStatus(409);
    $this->postJson("/api/permintaan/{$id}/batal")->assertStatus(409);
});

test('selesai oleh penolong yang sudah merespons (A2): 200, lalu pihak lain mendapat 409', function () {
    $korban = User::factory()->create();
    $penolong = User::factory()->create();
    $id = buatSos($korban);
    $responId = responSos($penolong, $id);

    Sanctum::actingAs($penolong);
    $this->postJson("/api/permintaan/{$id}/selesai")
        ->assertOk()
        ->assertJsonPath('status', 'selesai')
        ->assertJsonPath('waktu_selesai', fn ($v) => $v !== null);

    expect(ResponPenolong::findOrFail($responId)->status_respon)->toBe('selesai');

    Sanctum::actingAs($korban);
    $this->postJson("/api/permintaan/{$id}/selesai")->assertStatus(409);
});

test('aktif (A4): 404 kalau tidak sedang SOS, 200 berisi detail kalau ada, 404 lagi setelah selesai', function () {
    $korban = User::factory()->create();
    Sanctum::actingAs($korban);

    $this->getJson('/api/permintaan/aktif')
        ->assertNotFound()
        ->assertExactJson(['message' => 'Tidak ada permintaan aktif.']);

    $id = buatSos($korban);
    $penolong = User::factory()->create(['name' => 'Doni']);
    responSos($penolong, $id);

    Sanctum::actingAs($korban);
    $this->getJson('/api/permintaan/aktif')
        ->assertOk()
        ->assertJsonPath('id', $id)
        ->assertJsonPath('status', 'penolong_menuju')
        ->assertJsonPath('kategori.nama_kategori', 'Pingsan')
        ->assertJsonPath('respon.0.penolong.name', 'Doni');

    // Penolong tidak punya SOS sendiri, jadi baginya tetap 404.
    Sanctum::actingAs($penolong);
    $this->getJson('/api/permintaan/aktif')->assertNotFound();

    Sanctum::actingAs($korban);
    $this->postJson("/api/permintaan/{$id}/selesai")->assertOk();
    $this->getJson('/api/permintaan/aktif')->assertNotFound();
});

test('profil korban: 403 sebelum respon, 200 setelah respon (tersaring), 403 setelah selesai', function () {
    $korban = User::factory()->create(['name' => 'Tahta', 'no_telepon' => '081234567890']);
    $korban->profilKesehatan()->create([
        'golongan_darah' => 'O',
        'riwayat_penyakit' => 'Alergi dingin',
        'alergi' => 'Debu',
        'catatan_medis' => 'RAHASIA',
        'bagikan_alergi' => false,
        'bagikan_riwayat_penyakit' => true,
    ]);
    $korban->kontakDarurat()->create(['nama_kontak' => 'Pak Hendra', 'hubungan' => 'Paman', 'nomor_telepon' => '0813000005']);
    $korban->kontakDarurat()->create(['nama_kontak' => 'Rahasia', 'hubungan' => 'Adik', 'nomor_telepon' => '0813', 'bagikan_saat_darurat' => false]);
    $penolong = User::factory()->create();
    $id = buatSos($korban);

    Sanctum::actingAs($penolong);
    $this->getJson("/api/permintaan/{$id}/profil-korban")->assertForbidden();

    responSos($penolong, $id);
    $this->getJson("/api/permintaan/{$id}/profil-korban")
        ->assertOk()
        ->assertJsonPath('nama', 'Tahta')
        ->assertJsonPath('no_telepon', '081234567890')
        ->assertJsonPath('profil', ['golongan_darah' => 'O', 'riwayat_penyakit' => 'Alergi dingin'])
        ->assertJsonMissingPath('profil.catatan_medis')
        ->assertJsonMissingPath('profil.alergi')
        ->assertJsonCount(1, 'kontak_darurat')
        ->assertJsonPath('kontak_darurat.0.nama_kontak', 'Pak Hendra');

    Sanctum::actingAs($korban);
    $this->postJson("/api/permintaan/{$id}/selesai")->assertOk();

    Sanctum::actingAs($penolong);
    $this->getJson("/api/permintaan/{$id}/profil-korban")->assertForbidden();
});

test('profil korban: profil null kalau korban belum mengisi profil', function () {
    $id = buatSos(User::factory()->create());
    responSos($penolong = User::factory()->create(), $id);

    Sanctum::actingAs($penolong);
    $this->getJson("/api/permintaan/{$id}/profil-korban")->assertOk()->assertJsonPath('profil', null);
});

test('{id} yang bukan angka tidak cocok dengan route', function () {
    Sanctum::actingAs(User::factory()->create());

    $this->getJson('/api/permintaan/abc')->assertNotFound();
});
