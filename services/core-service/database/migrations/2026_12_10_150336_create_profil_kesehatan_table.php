<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('profil_kesehatan', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->restrictOnDelete()->cascadeOnUpdate();
            $table->string('golongan_darah', 5)->nullable();
            $table->text('alergi')->nullable();
            $table->text('riwayat_penyakit')->nullable();
            $table->text('obat_rutin')->nullable();
            $table->text('catatan_medis')->nullable();
            $table->string('dokumen_medis_path')->nullable();
            $table->boolean('bagikan_golongan_darah')->default(true);
            $table->boolean('bagikan_alergi')->default(true);
            $table->boolean('bagikan_riwayat_penyakit')->default(false);
            $table->boolean('bagikan_obat_rutin')->default(false);
            $table->boolean('bagikan_dokumen_medis')->default(false);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('profil_kesehatan');
    }
};
