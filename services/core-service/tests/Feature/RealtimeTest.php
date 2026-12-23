<?php

use App\Events\PermintaanDibuat;
use App\Events\ResponPenolongDiperbarui;
use App\Events\StatusPermintaanBerubah;
use App\Models\PermintaanBantuan;
use App\Models\ResponPenolong;
use App\Models\User;
use Database\Seeders\KategoriDaruratSeeder;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Event;
use Laravel\Sanctum\Sanctum;

beforeEach(fn () => $this->seed(KategoriDaruratSeeder::class));

test('SOS menyiarkan PermintaanDibuat ke channel privat darurat (A1)', function () {
    Event::fake([PermintaanDibuat::class]);

    $id = buatSos(User::factory()->create());

    Event::assertDispatched(PermintaanDibuat::class, function (PermintaanDibuat $e) use ($id) {
        return $e->permintaan->id === $id
            && $e->broadcastAs() === 'permintaan.dibuat'
            && $e->broadcastOn()[0]->name === 'private-darurat';
    });
});

test('StatusPermintaanBerubah dikirim ke private-darurat dan private-permintaan.{id} (A1)', function () {
    $id = buatSos(User::factory()->create());

    $channel = array_map(
        fn ($c) => $c->name,
        (new StatusPermintaanBerubah(PermintaanBantuan::findOrFail($id)))->broadcastOn()
    );

    expect($channel)->toBe(['private-darurat', "private-permintaan.{$id}"]);
});

test('izin channel darurat: semua user login boleh, tamu ditolak 401 (A1)', function () {
    $izin = Broadcast::driver()->getChannels()['darurat'];
    expect($izin(User::factory()->create()))->toBeTrue();

    $this->postJson('/api/broadcasting/auth', ['socket_id' => '1234.5678', 'channel_name' => 'private-darurat'])
        ->assertUnauthorized();
});

test('isi PermintaanDibuat tidak memuat data pribadi korban', function () {
    $korban = User::factory()->create(['name' => 'Tahta', 'no_telepon' => '0812000005']);
    $id = buatSos($korban);

    $isi = (new PermintaanDibuat(PermintaanBantuan::findOrFail($id)))->broadcastWith();

    expect($isi)->toHaveKeys(['id', 'kategori', 'latitude', 'longitude', 'status', 'waktu_mulai'])
        ->not->toHaveKey('user_id')
        ->not->toHaveKey('catatan_singkat')
        ->and($isi['kategori'])->toBe(['kode' => 'pingsan', 'nama_kategori' => 'Pingsan', 'ikon' => 'ico_pingsan.svg'])
        ->and(json_encode($isi))->not->toContain('Tahta')->not->toContain('0812000005')->not->toContain('RAHASIA');
});

test('isi ResponPenolongDiperbarui memakai penolong.name seperti REST (A6)', function () {
    $id = buatSos(User::factory()->create());
    $penolong = User::factory()->create(['name' => 'Doni']);
    $responId = responSos($penolong, $id);

    $isi = (new ResponPenolongDiperbarui(ResponPenolong::findOrFail($responId)))->broadcastWith();

    expect($isi['penolong'])->toBe(['id' => $penolong->id, 'name' => 'Doni'])
        ->and($isi)->toHaveKeys(['id', 'latitude_penolong', 'longitude_penolong', 'status_respon']);
});

test('respon, PATCH, dan selesai menyiarkan event yang sesuai', function () {
    Event::fake([StatusPermintaanBerubah::class, ResponPenolongDiperbarui::class]);

    $korban = User::factory()->create();
    $id = buatSos($korban);
    $responId = responSos(User::factory()->create(), $id);
    $this->patchJson("/api/respon/{$responId}", ['status_respon' => 'tiba'])->assertOk();

    Sanctum::actingAs($korban);
    $this->postJson("/api/permintaan/{$id}/selesai")->assertOk();

    // penolong_menuju (respon pertama) dan selesai
    Event::assertDispatchedTimes(StatusPermintaanBerubah::class, 2);
    Event::assertDispatched(StatusPermintaanBerubah::class, fn ($e) => $e->permintaan->status === 'selesai');
    // respon baru dan PATCH tiba
    Event::assertDispatchedTimes(ResponPenolongDiperbarui::class, 2);
    Event::assertDispatched(ResponPenolongDiperbarui::class, function (ResponPenolongDiperbarui $e) use ($id) {
        return $e->broadcastOn()[0]->name === "private-permintaan.{$id}";
    });
});

test('izin channel privat permintaan.{id}: korban dan penolong true, orang luar false', function () {
    $korban = User::factory()->create();
    $penolong = User::factory()->create();
    $orangLuar = User::factory()->create();
    $id = buatSos($korban);
    responSos($penolong, $id);

    $izin = Broadcast::driver()->getChannels()['permintaan.{id}'];

    expect($izin($korban, $id))->toBeTrue()
        ->and($izin($penolong, $id))->toBeTrue()
        ->and($izin($orangLuar, $id))->toBeFalse()
        ->and($izin($korban, 999999))->toBeFalse();
});

test('sekring: SOS tetap 201 dan tersimpan walaupun Reverb mati', function () {
    config([
        'broadcasting.default' => 'reverb',
        'broadcasting.connections.reverb.key' => 'uji',
        'broadcasting.connections.reverb.secret' => 'uji',
        'broadcasting.connections.reverb.app_id' => 'uji',
        'broadcasting.connections.reverb.options.host' => '127.0.0.1',
        'broadcasting.connections.reverb.options.port' => 8089,
        'broadcasting.connections.reverb.options.scheme' => 'http',
        'broadcasting.connections.reverb.options.useTLS' => false,
    ]);

    $korban = User::factory()->create();
    Sanctum::actingAs($korban);

    $this->postJson('/api/permintaan', ['kategori_id' => kategoriId(), 'latitude' => -7.68, 'longitude' => 110.41])
        ->assertCreated();

    expect(PermintaanBantuan::where('user_id', $korban->id)->count())->toBe(1);
});
