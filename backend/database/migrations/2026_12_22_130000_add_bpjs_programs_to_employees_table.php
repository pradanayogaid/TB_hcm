<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->boolean('bpjs_jkk')->nullable();
            $table->boolean('bpjs_jkm')->nullable();
            $table->boolean('bpjs_jht')->nullable();
            $table->boolean('bpjs_jp')->nullable();
            $table->boolean('bpjs_jkp')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->dropColumn(['bpjs_jkk', 'bpjs_jkm', 'bpjs_jht', 'bpjs_jp', 'bpjs_jkp']);
        });
    }
};
