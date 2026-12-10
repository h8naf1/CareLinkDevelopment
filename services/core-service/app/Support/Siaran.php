<?php

namespace App\Support;

/**
 * "Sekring" untuk siaran realtime: kalau Reverb mati, error dicatat di log
 * dan request tetap berjalan. Meminta bantuan lebih penting daripada notifikasi.
 */
class Siaran
{
    public static function kirim(object $event): void
    {
        rescue(function () use ($event) {
            // Sengaja tanpa "return": broadcast() mengembalikan PendingBroadcast yang baru
            // benar-benar mengirim saat objeknya dihancurkan. Kalau objek itu dikembalikan
            // keluar dari closure, pengiriman (dan error-nya) terjadi di luar rescue().
            broadcast($event);
        }, report: true);
    }
}
