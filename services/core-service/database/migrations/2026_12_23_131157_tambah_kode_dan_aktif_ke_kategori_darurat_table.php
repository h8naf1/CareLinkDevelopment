<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Tambah kolom. "kode" sementara karena baris lama blm punya kode dan boleh kosong
        Schema::table('kategori_darurat', function (Blueprint $table) {
            $table->string('kode', 50)->nullable()->unique()->after('id');
            $table->boolean('aktif')->default(true)->after('deskripsi');
        });

        // 2. Isi kode kategori yang sudah ada, mengikuti kunci fallback_p3k.json di ai-faskes-service.
        $peta = [
            'Pingsan' => 'pingsan',
            'Sesak Napas' => 'sesak_napas',
            'Kecelakaan' => 'kecelakaan_lalu_lintas',
            'Kejang' => 'kejang',
            'Pendarahan' => 'perdarahan',
            'Luka Bakar' => 'luka_bakar',
            'Lainnya' => 'lainnya',
        ];

        foreach (DB::table('kategori_darurat')->get(['id', 'nama_kategori']) as $kategori) {
            DB::table('kategori_darurat')
                ->where('id', $kategori->id)
                ->update(['kode' => $peta[$kategori->nama_kategori] ?? Str::slug($kategori->nama_kategori, '_')]);
        }

        // Istilah medis yang baku adalah "perdarahan".
        DB::table('kategori_darurat')
            ->where('kode', 'perdarahan')
            ->where('nama_kategori', 'Pendarahan')
            ->update(['nama_kategori' => 'Perdarahan']);

        // 3. Setelah semua terisi, kode hrs ada
        Schema::table('kategori_darurat', function (Blueprint $table) {
            $table->string('kode', 50)->nullable(false)->change();
        });
    }

    public function down(): void
    {
        Schema::table('kategori_darurat', function (Blueprint $table) {
            $table->dropUnique(['kode']);
            $table->dropColumn(['kode', 'aktif']);
        });
    }
};
