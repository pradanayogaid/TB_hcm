<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $now = now();
        DB::table('payroll_settings')->insertOrIgnore([
            ['key' => 'overtime_rate_tb', 'label' => 'Tarif lembur TB (Rp per poin)', 'value' => null, 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'overtime_rate_kkb', 'label' => 'Tarif lembur KKB (Rp per poin)', 'value' => null, 'created_at' => $now, 'updated_at' => $now],
        ]);
    }

    public function down(): void
    {
        DB::table('payroll_settings')->whereIn('key', ['overtime_rate_tb', 'overtime_rate_kkb'])->delete();
    }
};
