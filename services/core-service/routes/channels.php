<?php

use App\Models\PermintaanBantuan;
use App\Models\User;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

// Kontrak A1: semua user yang login boleh mendengar SOS baru dan perubahan statusnya.
// Tamu ditolak oleh middleware auth:sanctum di /api/broadcasting/auth sebelum sampai sini.
Broadcast::channel('darurat', fn (User $user) => true);

// Sama dengan GET /api/permintaan/{id}: hanya korban dan penolongnya.
Broadcast::channel('permintaan.{id}', function (User $user, string $id) {
    $p = PermintaanBantuan::find((int) $id);

    return $p && ($p->user_id === $user->id
        || $p->respon()->where('penolong_id', $user->id)->exists());
});
