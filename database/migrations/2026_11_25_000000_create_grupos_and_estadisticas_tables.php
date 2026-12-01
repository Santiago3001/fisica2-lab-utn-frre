<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('grupos', function (Blueprint $table) {
            $table->string('codigo', 40)->primary();
            $table->json('datos');
            $table->timestamps();
        });

        Schema::create('estadisticas', function (Blueprint $table) {
            $table->string('id', 32)->primary();
            $table->unsignedBigInteger('total')->default(0);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('estadisticas');
        Schema::dropIfExists('grupos');
    }
};
