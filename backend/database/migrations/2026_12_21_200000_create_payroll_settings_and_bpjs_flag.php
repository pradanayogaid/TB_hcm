<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Pengaturan payroll yang bisa diubah admin (tarif BPJS Ketenagakerjaan)
     * dan penanda peserta BPJS Ketenagakerjaan per karyawan.
     * JKK, JKM, dan batas upah JP sengaja NULL: diisi admin perusahaan.
     */
    public function up(): void
    {
        Schema::create('payroll_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key', 50)->unique();
            $table->string('label', 120);
            $table->decimal('value', 14, 4)->nullable();
            $table->timestamps();
        });

        $now = now();
        DB::table('payroll_settings')->insert([
            ['key' => 'jht_employer', 'label' => 'JHT perusahaan (%)', 'value' => 3.7, 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'jht_employee', 'label' => 'JHT karyawan (%)', 'value' => 2, 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'jp_employer', 'label' => 'JP perusahaan (%)', 'value' => 2, 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'jp_employee', 'label' => 'JP karyawan (%)', 'value' => 1, 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'jp_wage_cap', 'label' => 'Batas upah JP (Rp)', 'value' => null, 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'jkk_rate', 'label' => 'JKK perusahaan (%)', 'value' => null, 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'jkm_rate', 'label' => 'JKM perusahaan (%)', 'value' => null, 'created_at' => $now, 'updated_at' => $now],
        ]);

        Schema::table('employee_profiles', function (Blueprint $table) {
            $table->boolean('bpjs_tk_member')->default(false)->after('ptkp');
        });
    }

    public function down(): void
    {
        Schema::table('employee_profiles', function (Blueprint $table) {
            $table->dropColumn('bpjs_tk_member');
        });

        Schema::dropIfExists('payroll_settings');
    }
};
