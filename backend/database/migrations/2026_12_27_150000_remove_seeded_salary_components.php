<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $defaults = [
            ['Gaji Pokok', 'Earning', 'Gaji Pokok', 0, 'Ya'],
            ['Tunjangan Jabatan', 'Earning', 'Persen', 5, 'Ya'],
            ['Tunjangan Transport', 'Earning', 'Tetap', 600000, 'Tidak'],
            ['Tunjangan Makan', 'Earning', 'Tetap', 400000, 'Tidak'],
            ['BPJS Kesehatan', 'Deduction', 'Persen', 1, '—'],
            ['BPJS Ketenagakerjaan', 'Deduction', 'Persen', 2, '—'],
            ['PPh 21', 'Deduction', 'Manual', 0, '—'],
            ['Potongan Absensi', 'Deduction', 'Manual', 0, '—'],
        ];

        foreach ($defaults as [$name, $type, $calc, $value, $taxable]) {
            DB::table('salary_components')
                ->where('name', $name)
                ->where('type', $type)
                ->where('calc', $calc)
                ->where('value', $value)
                ->where('taxable', $taxable)
                ->where('payroll_group', 'Tetap')
                ->whereNull('daily_rates')
                ->delete();
        }
    }

    public function down(): void
    {
        // Default components remain removed after rollback to preserve the clean HCM setup.
    }
};
