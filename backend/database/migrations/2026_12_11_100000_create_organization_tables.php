<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            // admin, hrd, finance, manajemen, karyawan
            $t->string('role', 20)->default('karyawan');
        });
        Schema::create('divisions', function (Blueprint $t) {
            $t->id();
            $t->string('name')->unique();
            $t->timestamps();
        });
        Schema::create('departments', function (Blueprint $t) {
            $t->id();
            $t->foreignId('division_id')->constrained()->restrictOnDelete();
            $t->string('name')->unique();
            $t->string('location')->nullable();
            $t->string('status', 20)->default('Aktif');
            $t->timestamps();
        });
        Schema::create('positions', function (Blueprint $t) {
            $t->id();
            $t->foreignId('department_id')->constrained()->restrictOnDelete();
            $t->string('title');
            $t->string('level', 30);
            $t->string('status', 20)->default('Aktif');
            $t->timestamps();
            $t->unique(['department_id', 'title']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('positions');
        Schema::dropIfExists('departments');
        Schema::dropIfExists('divisions');
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn('role'));
    }
};
