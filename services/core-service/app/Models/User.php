<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property CarbonImmutable|null $email_verified_at
 * @property string $password
 * @property string $no_telepon
 * @property string $role
 * @property float|null $latitude
 * @property float|null $longitude
 * @property bool $izin_lokasi
 * @property bool $izin_notifikasi
 * @property bool $tampilkan_pin
 * @property string|null $foto_profil_path
 * @property string|null $push_subscription
 * @property string|null $remember_token
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable(['name', 'email', 'password', 'no_telepon', 'latitude', 'longitude',
    'izin_lokasi', 'izin_notifikasi', 'tampilkan_pin', 'foto_profil_path', 'push_subscription'])]
#[Hidden(['password', 'remember_token', 'push_subscription'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'izin_lokasi' => 'boolean',
            'izin_notifikasi' => 'boolean',
            'tampilkan_pin' => 'boolean',
            'latitude' => 'float',
            'longitude' => 'float',
        ];
    }

    /** @return HasOne<ProfilKesehatan, $this> */
    public function profilKesehatan(): HasOne
    {
        return $this->hasOne(ProfilKesehatan::class);
    }

    /** @return HasMany<KontakDarurat, $this> */
    public function kontakDarurat(): HasMany
    {
        return $this->hasMany(KontakDarurat::class);
    }
}
