<?php

use App\Models\PermintaanBantuan;
use App\Models\User;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

// Sama dengan GET /api/permintaan/{id}: hanya korban dan penolongnya.
Broadcast::channel('permintaan.{id}', function (User $user, string $id) {
    $p = PermintaanBantuan::find((int) $id);

    return $p && ($p->user_id === $user->id
        || $p->respon()->where('penolong_id', $user->id)->exists());
});
