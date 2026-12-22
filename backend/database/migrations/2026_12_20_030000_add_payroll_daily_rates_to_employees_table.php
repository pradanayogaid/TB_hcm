<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Tarif harian dasar per karyawan (D4/D5 pada workbook PERHITUNGAN GAJI).
     * Nullable: bila kosong, payroll memakai tarif standar skema kontrak.
     */
    public function up(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->decimal('payroll_kkb_daily_rate', 12, 2)->nullable()->after('payroll_location');
            $table->decimal('payroll_tb_daily_rate', 12, 2)->nullable()->after('payroll_kkb_daily_rate');
        });
    }

    public function down(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->dropColumn(['payroll_kkb_daily_rate', 'payroll_tb_daily_rate']);
        });
    }
};
