<?php

use App\Models\User;
use Database\Seeders\KategoriDaruratSeeder;
use Laravel\Sanctum\Sanctum;

beforeEach(fn () => $this->seed(KategoriDaruratSeeder::class));

test('register 201 dan role tetap user meskipun dikirim role=admin', function () {
    $this->postJson('/api/register', [
        'name' => 'Budi',
        'email' => 'budi@carelink.id',
        'password' => 'rahasia123',
        'no_telepon' => '081234567890',
        'role' => 'admin',
    ])
        ->assertCreated()
        ->assertJsonStructure(['token', 'user' => ['id', 'name', 'email', 'role', 'izin_lokasi']])
        ->assertJsonPath('user.role', 'user')
        ->assertJsonMissingPath('user.password');

    expect(User::where('email', 'budi@carelink.id')->value('role'))->toBe('user');
});

test('register 422 dengan pesan bahasa Indonesia', function () {
    $this->postJson('/api/register', [])
        ->assertUnprocessable()
        ->assertJsonPath('errors.name.0', 'Nama wajib diisi.')
        ->assertJsonPath('errors.password.0', 'Kata sandi wajib diisi.')
        ->assertJsonPath('errors.no_telepon.0', 'Nomor telepon wajib diisi.');
});

test('register 422 kalau email sudah dipakai', function () {
    User::factory()->create(['email' => 'ada@carelink.id']);

    $this->postJson('/api/register', [
        'name' => 'X', 'email' => 'ada@carelink.id', 'password' => 'rahasia123', 'no_telepon' => '0812',
    ])->assertUnprocessable()->assertJsonPath('errors.email.0', 'Email sudah dipakai.');
});

test('password akun hasil register tidak ter-hash dua kali', function () {
    $this->postJson('/api/register', [
        'name' => 'Budi', 'email' => 'budi@carelink.id', 'password' => 'rahasia123', 'no_telepon' => '0812',
    ])->assertCreated();

    $this->postJson('/api/login', ['email' => 'budi@carelink.id', 'password' => 'rahasia123'])->assertOk();
});

test('login benar mengembalikan token dan user tanpa password', function () {
    User::factory()->create(['email' => 'aufaa@carelink.id', 'password' => 'password123']);

    $this->postJson('/api/login', ['email' => 'aufaa@carelink.id', 'password' => 'password123'])
        ->assertOk()
        ->assertJsonStructure(['token', 'user'])
        ->assertJsonMissingPath('user.password')
        ->assertJsonMissingPath('user.push_subscription');
});

test('login salah memberi pesan yang sama untuk password salah dan email tidak terdaftar', function () {
    User::factory()->create(['email' => 'aufaa@carelink.id', 'password' => 'password123']);

    $salahPassword = $this->postJson('/api/login', ['email' => 'aufaa@carelink.id', 'password' => 'salah'])
        ->assertUnprocessable()->json('message');
    $tidakTerdaftar = $this->postJson('/api/login', ['email' => 'siapa@carelink.id', 'password' => 'password123'])
        ->assertUnprocessable()->json('message');

    expect($salahPassword)->toBe('Email atau kata sandi salah.')->toBe($tidakTerdaftar);
});

test('/me 401 tanpa token dengan pesan bahasa Indonesia', function () {
    $this->getJson('/api/me')
        ->assertUnauthorized()
        ->assertExactJson(['message' => 'Silakan masuk terlebih dahulu.']);
});

test('/me mengembalikan data pemilik token', function () {
    $user = User::factory()->create();
    Sanctum::actingAs($user);

    $this->getJson('/api/me')->assertOk()->assertJsonPath('id', $user->id);
});

test('PATCH /me/pengaturan (A5): boleh sebagian, kolom lain tidak ikut berubah', function () {
    $user = User::factory()->create(['izin_lokasi' => false, 'izin_notifikasi' => false, 'tampilkan_pin' => true]);
    Sanctum::actingAs($user);

    $this->patchJson('/api/me/pengaturan', ['izin_lokasi' => true])
        ->assertOk()
        ->assertJsonPath('izin_lokasi', true)
        ->assertJsonPath('izin_notifikasi', false)
        ->assertJsonPath('tampilkan_pin', true);

    // Kolom di luar saklar izin diabaikan, termasuk usaha menaikkan role.
    $this->patchJson('/api/me/pengaturan', ['tampilkan_pin' => false, 'role' => 'admin', 'name' => 'Ganti Nama'])
        ->assertOk()
        ->assertJsonPath('tampilkan_pin', false)
        ->assertJsonPath('role', 'user')
        ->assertJsonPath('name', $user->name);
});

test('PATCH /me/pengaturan menolak nilai bukan boolean dan butuh login', function () {
    $this->patchJson('/api/me/pengaturan', ['izin_lokasi' => true])->assertUnauthorized();

    Sanctum::actingAs(User::factory()->create());
    $this->patchJson('/api/me/pengaturan', ['izin_lokasi' => 'mungkin'])
        ->assertUnprocessable()
        ->assertJsonPath('errors.izin_lokasi.0', 'Izin lokasi harus bernilai benar atau salah.');
});

test('logout menghapus token yang dipakai', function () {
    $user = User::factory()->create(['email' => 'aufaa@carelink.id', 'password' => 'password123']);
    $token = $this->postJson('/api/login', ['email' => 'aufaa@carelink.id', 'password' => 'password123'])->json('token');

    expect($user->tokens()->count())->toBe(1);

    $this->withToken($token)->postJson('/api/logout')->assertOk()->assertJsonPath('message', 'Berhasil keluar.');

    expect($user->tokens()->count())->toBe(0);
});

test('login ke-6 dalam satu menit dibalas 429 dengan pesan bahasa Indonesia', function () {
    foreach (range(1, 5) as $i) {
        $this->postJson('/api/login', ['email' => 'aufaa@carelink.id', 'password' => 'salah'])->assertUnprocessable();
    }

    $this->postJson('/api/login', ['email' => 'aufaa@carelink.id', 'password' => 'salah'])
        ->assertTooManyRequests()
        ->assertHeader('Retry-After')
        ->assertJsonMissingPath('trace')
        ->assertJsonPath('message', fn (string $pesan) => str_starts_with($pesan, 'Terlalu banyak percobaan. Coba lagi dalam'));
});

test('register menolak kata sandi yang hanya berisi spasi (TC-EDG-14)', function () {
    $this->postJson('/api/register', [
        'name' => 'Uji Spasi',
        'email' => 'spasi@mail.com',
        'no_telepon' => '081200000099',
        'password' => '        ',
    ])->assertStatus(422)
        ->assertJsonValidationErrors(['password']);
});
