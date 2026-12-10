<?php

use App\Models\KategoriDarurat;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/*
|--------------------------------------------------------------------------
| Test Case
|--------------------------------------------------------------------------
|
| The closure you provide to your test functions is always bound to a specific PHPUnit test
| case class. By default, that class is "PHPUnit\Framework\TestCase". Of course, you may
| need to change it using the "pest()" function to bind different classes or traits.
|
*/

pest()->extend(TestCase::class)
    ->use(RefreshDatabase::class)
    ->in('Feature');

/*
|--------------------------------------------------------------------------
| Expectations
|--------------------------------------------------------------------------
|
| When you're writing tests, you often need to check that values meet certain conditions. The
| "expect()" function gives you access to a set of "expectations" methods that you can use
| to assert different things. Of course, you may extend the Expectation API at any time.
|
*/

expect()->extend('toBeOne', function () {
    return $this->toBe(1);
});

/*
|--------------------------------------------------------------------------
| Functions
|--------------------------------------------------------------------------
|
| While Pest is very powerful out-of-the-box, you may have some testing code specific to your
| project that you don't want to repeat in every file. Here you can also expose helpers as
| global functions to help you to reduce the number of lines of code in your test files.
|
*/

/**
 * Id kategori berdasarkan namanya. Jangan menulis id langsung (mis. 1): di MySQL,
 * RefreshDatabase membatalkan transaksi tetapi AUTO_INCREMENT tidak ikut kembali,
 * sehingga kategori di test berikutnya mendapat id 8-14, 15-21, dan seterusnya.
 */
function kategoriId(string $nama = 'Pingsan'): int
{
    return (int) KategoriDarurat::where('nama_kategori', $nama)->value('id');
}

/**
 * Login sebagai $korban lalu menekan tombol SOS. Mengembalikan id permintaan.
 * Lokasi default: posisi Tahta di data demo.
 */
function buatSos(User $korban, float $lat = -7.6865, float $lng = 110.4161, string $kategori = 'Pingsan'): int
{
    Sanctum::actingAs($korban);

    return test()->postJson('/api/permintaan', [
        'kategori_id' => kategoriId($kategori),
        'latitude' => $lat,
        'longitude' => $lng,
        'catatan_singkat' => 'RAHASIA-catatan',
    ])->assertCreated()->json('id');
}

/** Login sebagai $penolong lalu menekan "Saya bantu". Mengembalikan id respon. */
function responSos(User $penolong, int $permintaanId): int
{
    Sanctum::actingAs($penolong);

    return test()->postJson("/api/permintaan/{$permintaanId}/respon", [
        'latitude_penolong' => -7.6881,
        'longitude_penolong' => 110.4142,
    ])->assertCreated()->json('id');
}
