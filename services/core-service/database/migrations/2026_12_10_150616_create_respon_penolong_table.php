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
        Schema::create('respon_penolong', function (Blueprint $table) {
            $table->id();
            $table->foreignId('permintaan_id')->constrained('permintaan_bantuan')->restrictOnDelete()->cascadeOnUpdate();
            $table->foreignId('penolong_id')->constrained('users')->restrictOnDelete()->cascadeOnUpdate();
            $table->decimal('latitude_penolong', 10, 8);
            $table->decimal('longitude_penolong', 11, 8);
            $table->enum('status_respon', ['menuju', 'tiba', 'selesai'])->default('menuju');
            $table->timestamps();

            $table->unique(['permintaan_id', 'penolong_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('respon_penolong');
    }
};
