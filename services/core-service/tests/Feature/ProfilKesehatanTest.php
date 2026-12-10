<?php

use App\Models\ProfilKesehatan;
use App\Models\User;
use Database\Seeders\KategoriDaruratSeeder;
use Laravel\Sanctum\Sanctum;

beforeEach(fn () => $this->seed(KategoriDaruratSeeder::class));

test('GET profil 404 kalau user belum punya profil', function () {
    Sanctum::actingAs(User::factory()->create());

    $this->getJson('/api/profil-kesehatan')
        ->assertNotFound()
        ->assertExactJson(['message' => 'Profil kesehatan belum diisi.']);
});

test('PUT membuat profil baru dengan saklar default, lalu memperbarui tanpa menyentuh kolom lain', function () {
    $user = User::factory()->create();
    Sanctum::actingAs($user);

    $this->putJson('/api/profil-kesehatan', ['golongan_darah' => 'O', 'alergi' => 'Debu'])
        ->assertOk()
        ->assertJsonPath('user_id', $user->id)
        ->assertJsonPath('bagikan_golongan_darah', true)
        ->assertJsonPath('bagikan_alergi', true)
        ->assertJsonPath('bagikan_riwayat_penyakit', false)
        ->assertJsonPath('bagikan_obat_rutin', false)
        ->assertJsonPath('bagikan_dokumen_medis', false);

    $this->putJson('/api/profil-kesehatan', ['bagikan_alergi' => false])
        ->assertOk()
        ->assertJsonPath('bagikan_alergi', false)
        ->assertJsonPath('golongan_darah', 'O')
        ->assertJsonPath('alergi', 'Debu');

    expect(ProfilKesehatan::where('user_id', $user->id)->count())->toBe(1);
});

test('PUT dengan nilai tidak valid dibalas 422', function () {
    Sanctum::actingAs(User::factory()->create());

    $this->putJson('/api/profil-kesehatan', ['golongan_darah' => 'ABCDEFG', 'bagikan_alergi' => 'abc'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['golongan_darah', 'bagikan_alergi']);
});

test('user_id dan dokumen_medis_path yang disusupkan diabaikan', function () {
    $aufaa = User::factory()->create();
    $tahta = User::factory()->create();
    $tahta->profilKesehatan()->create(['catatan_medis' => 'milik Tahta']);

    Sanctum::actingAs($aufaa);
    $this->putJson('/api/profil-kesehatan', [
        'user_id' => $tahta->id,
        'dokumen_medis_path' => 'docs/palsu.pdf',
        'catatan_medis' => 'diretas',
    ])->assertOk()->assertJsonPath('user_id', $aufaa->id)->assertJsonPath('dokumen_medis_path', null);

    expect($tahta->profilKesehatan()->value('catatan_medis'))->toBe('milik Tahta');
});

test('dataUntukPenolong hanya meloloskan kolom yang saklarnya menyala', function (array $saklar, array $harapan) {
    $profil = new ProfilKesehatan(array_merge([
        'golongan_darah' => 'AB',
        'alergi' => 'Penisilin',
        'riwayat_penyakit' => 'Hipertensi',
        'obat_rutin' => 'Amlodipin',
        'catatan_medis' => 'RAHASIA',
    ], $saklar));
    $profil->dokumen_medis_path = 'docs/u4.pdf';

    $hasil = $profil->dataUntukPenolong();

    expect(array_keys($hasil))->toEqualCanonicalizing($harapan)
        ->and($hasil)->not->toHaveKey('catatan_medis');
})->with([
    'semua mati' => [
        ['bagikan_golongan_darah' => false, 'bagikan_alergi' => false, 'bagikan_riwayat_penyakit' => false, 'bagikan_obat_rutin' => false, 'bagikan_dokumen_medis' => false],
        [],
    ],
    'seperti Dzakki di dump' => [
        ['bagikan_golongan_darah' => true, 'bagikan_alergi' => true, 'bagikan_riwayat_penyakit' => false, 'bagikan_obat_rutin' => true, 'bagikan_dokumen_medis' => false],
        ['golongan_darah', 'alergi', 'obat_rutin'],
    ],
    'semua menyala' => [
        ['bagikan_golongan_darah' => true, 'bagikan_alergi' => true, 'bagikan_riwayat_penyakit' => true, 'bagikan_obat_rutin' => true, 'bagikan_dokumen_medis' => true],
        ['golongan_darah', 'alergi', 'riwayat_penyakit', 'obat_rutin', 'dokumen_medis_path'],
    ],
]);
