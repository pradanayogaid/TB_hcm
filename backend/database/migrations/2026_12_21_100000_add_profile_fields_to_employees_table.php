<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Kolom tambahan sesuai DATA KARYAWAN.xlsx (informasi karyawan).
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->string('company', 50)->nullable()->after('bank_account');
            $table->string('ptkp', 10)->nullable()->after('company');
            $table->string('nik', 20)->nullable()->after('ptkp');
            $table->string('birth_place', 100)->nullable()->after('nik');
            $table->text('address')->nullable()->after('birth_place');
            $table->string('education', 50)->nullable()->after('address');
            $table->string('major', 100)->nullable()->after('education');
            $table->string('blood_type', 5)->nullable()->after('major');
            $table->text('disc_character')->nullable()->after('blood_type');
            $table->text('note')->nullable()->after('disc_character');
        });
    }

    public function down(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->dropColumn(['company', 'ptkp', 'nik', 'birth_place', 'address', 'education', 'major', 'blood_type', 'disc_character', 'note']);
        });
    }
};
