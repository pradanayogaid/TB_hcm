<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $now = now();
        $rows = [];
        foreach ([
            '17:00' => 0.5, '17:30' => 1, '18:00' => 1.5, '18:30' => 2,
            '19:00' => 1.5, '19:30' => 2, '20:00' => 2.5, '20:30' => 3,
            '21:00' => 3.5, '21:30' => 4, '22:00' => 4.5, '22:30' => 5,
            '23:00' => 5.5, '23:30' => 6, '24:00' => 6.5,
        ] as $time => $points) {
            $rows[] = [
                'key' => 'overtime_kkb_point_'.str_replace(':', '', $time),
                'label' => 'Poin lembur KKB pada '.$time,
                'value' => $points,
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }
        DB::table('payroll_settings')->insertOrIgnore($rows);
    }

    public function down(): void
    {
        DB::table('payroll_settings')->where('key', 'like', 'overtime_kkb_point_%')->delete();
    }
};
