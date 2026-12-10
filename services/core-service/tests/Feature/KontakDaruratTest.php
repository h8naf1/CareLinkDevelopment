<?php

use App\Models\KontakDarurat;
use App\Models\User;
use Database\Seeders\KategoriDaruratSeeder;
use Laravel\Sanctum\Sanctum;

beforeEach(fn () => $this->seed(KategoriDaruratSeeder::class));

test('CRUD kontak milik sendiri: 201, 200, 200, 204', function () {
    $user = User::factory()->create();
    Sanctum::actingAs($user);

    $id = $this->postJson('/api/kontak-darurat', [
        'nama_kontak' => 'Ibu Sari', 'hubungan' => 'Ibu', 'nomor_telepon' => '0813000002',
    ])
        ->assertCreated()
        ->assertJsonPath('user_id', $user->id)
        ->assertJsonPath('bagikan_saat_darurat', true)
        ->json('id');

    $this->getJson('/api/kontak-darurat')->assertOk()->assertJsonCount(1)->assertJsonPath('0.id', $id);

    $this->putJson("/api/kontak-darurat/{$id}", ['bagikan_saat_darurat' => false])
        ->assertOk()
        ->assertJsonPath('bagikan_saat_darurat', false)
        ->assertJsonPath('nama_kontak', 'Ibu Sari');

    $this->deleteJson("/api/kontak-darurat/{$id}")->assertNoContent();

    expect(KontakDarurat::find($id))->toBeNull();
});

test('POST kontak tidak lengkap dibalas 422', function () {
    Sanctum::actingAs(User::factory()->create());

    $this->postJson('/api/kontak-darurat', ['nama_kontak' => 'X'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['hubungan', 'nomor_telepon']);
});

test('user_id yang disusupkan saat membuat kontak diabaikan', function () {
    $aufaa = User::factory()->create();
    $hanafi = User::factory()->create();
    Sanctum::actingAs($aufaa);

    $this->postJson('/api/kontak-darurat', [
        'nama_kontak' => 'Om Joko', 'hubungan' => 'Paman', 'nomor_telepon' => '0813', 'user_id' => $hanafi->id,
    ])->assertCreated()->assertJsonPath('user_id', $aufaa->id);

    expect($hanafi->kontakDarurat()->count())->toBe(0);
});

test('kontak milik orang lain: tidak terlihat, 404 saat diubah atau dihapus, dan datanya tetap utuh', function () {
    $hanafi = User::factory()->create();
    $kontak = $hanafi->kontakDarurat()->create(['nama_kontak' => 'Bapak Budi', 'hubungan' => 'Ayah', 'nomor_telepon' => '0813000001']);

    Sanctum::actingAs(User::factory()->create());

    $this->getJson('/api/kontak-darurat')->assertOk()->assertJsonCount(0);
    $this->putJson("/api/kontak-darurat/{$kontak->id}", ['nama_kontak' => 'Diretas'])
        ->assertNotFound()
        ->assertExactJson(['message' => 'Data tidak ditemukan.']);
    $this->deleteJson("/api/kontak-darurat/{$kontak->id}")->assertNotFound();

    expect($kontak->fresh()?->nama_kontak)->toBe('Bapak Budi');
});

test('endpoint kontak butuh login', function () {
    $this->getJson('/api/kontak-darurat')->assertUnauthorized();
});
