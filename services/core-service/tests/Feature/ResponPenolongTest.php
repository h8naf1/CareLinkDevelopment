<?php

use App\Models\PermintaanBantuan;
use App\Models\User;
use Database\Seeders\KategoriDaruratSeeder;
use Laravel\Sanctum\Sanctum;

beforeEach(fn () => $this->seed(KategoriDaruratSeeder::class));

test('tidak bisa merespons permintaan sendiri', function () {
    $korban = User::factory()->create();
    $id = buatSos($korban);

    $this->postJson("/api/permintaan/{$id}/respon", ['latitude_penolong' => -7.68, 'longitude_penolong' => 110.41])
        ->assertForbidden()
        ->assertExactJson(['message' => 'Anda tidak bisa merespons permintaan sendiri.']);
});

test('respon pertama mengubah status diminta menjadi penolong_menuju', function () {
    $id = buatSos(User::factory()->create());
    expect(PermintaanBantuan::findOrFail($id)->status)->toBe('diminta');

    responSos(User::factory()->create(), $id);

    expect(PermintaanBantuan::findOrFail($id)->status)->toBe('penolong_menuju');
});

test('respon ganda dari penolong yang sama dibalas 409', function () {
    $id = buatSos(User::factory()->create());
    $penolong = User::factory()->create();
    responSos($penolong, $id);

    $this->postJson("/api/permintaan/{$id}/respon", ['latitude_penolong' => -7.68, 'longitude_penolong' => 110.41])
        ->assertStatus(409)
        ->assertExactJson(['message' => 'Anda sudah merespons permintaan ini.']);
});

test('respon ke permintaan yang sudah tidak aktif dibalas 409', function () {
    $korban = User::factory()->create();
    $id = buatSos($korban);
    $this->postJson("/api/permintaan/{$id}/batal")->assertOk();

    Sanctum::actingAs(User::factory()->create());
    $this->postJson("/api/permintaan/{$id}/respon", ['latitude_penolong' => -7.68, 'longitude_penolong' => 110.41])
        ->assertStatus(409);
});

test('status respon hanya boleh maju', function () {
    $id = buatSos(User::factory()->create());
    $responId = responSos(User::factory()->create(), $id);

    $this->patchJson("/api/respon/{$responId}", ['status_respon' => 'tiba', 'latitude_penolong' => -7.6866])
        ->assertOk()
        ->assertJsonPath('status_respon', 'tiba')
        ->assertJsonPath('latitude_penolong', -7.6866);

    $this->patchJson("/api/respon/{$responId}", ['status_respon' => 'menuju'])
        ->assertUnprocessable()
        ->assertJsonPath('errors.status_respon.0', 'Status tidak boleh mundur dari tiba ke menuju.');

    $this->patchJson("/api/respon/{$responId}", ['status_respon' => 'terbang'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('status_respon');
});

test('respon orang lain tidak bisa diubah', function () {
    $id = buatSos(User::factory()->create());
    $responId = responSos(User::factory()->create(), $id);

    Sanctum::actingAs(User::factory()->create());
    $this->patchJson("/api/respon/{$responId}", ['status_respon' => 'selesai'])
        ->assertForbidden()
        ->assertExactJson(['message' => 'Bukan respon Anda.']);
});

test('PATCH respon setelah permintaan berakhir dibalas 409', function (string $akhir) {
    $korban = User::factory()->create();
    $id = buatSos($korban);
    $penolong = User::factory()->create();
    $responId = responSos($penolong, $id);

    Sanctum::actingAs($korban);
    $this->postJson("/api/permintaan/{$id}/{$akhir}")->assertOk();

    Sanctum::actingAs($penolong);
    $this->patchJson("/api/respon/{$responId}", ['latitude_penolong' => -7.7])
        ->assertStatus(409)
        ->assertExactJson(['message' => 'Permintaan ini sudah tidak aktif.']);
})->with(['selesai', 'batal']);

test('balasan respon tidak membawa data permintaan atau korban', function () {
    $id = buatSos(User::factory()->create());
    $responId = responSos(User::factory()->create(), $id);

    $this->patchJson("/api/respon/{$responId}", ['status_respon' => 'tiba'])
        ->assertOk()
        ->assertJsonMissingPath('permintaan')
        ->assertJsonMissingPath('penolong');
});
