<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $now = now();
        $settings = [];

        foreach (['TK', 'K'] as $status) {
            for ($dependents = 0; $dependents <= 3; $dependents++) {
                $key = 'ptkp_'.strtolower($status).'_'.$dependents;
                $settings[] = [
                    'key' => $key,
                    'label' => "PTKP {$status}/{$dependents} (Rp/tahun)",
                    'value' => $status === 'TK' && $dependents === 0 ? 54000000 : 0,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }
        }

        DB::table('payroll_settings')->insertOrIgnore($settings);
    }

    public function down(): void
    {
        DB::table('payroll_settings')->where('key', 'like', 'ptkp\_%')->delete();
    }
};
