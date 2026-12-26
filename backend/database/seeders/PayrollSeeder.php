<?php

namespace Database\Seeders;

use App\Models\PayrollPeriod;
use App\Models\SalaryPayment;
use App\Models\User;
use App\Services\PayrollService;
use Illuminate\Database\Seeder;

/** Periode contoh dari app.js: Okt & Nov 2026 sudah dibayar, Des 2026 masih Draft. Hanya untuk lokal. */
class PayrollSeeder extends Seeder
{
    public function run(PayrollService $payroll): void
    {
        if (! app()->environment('local')) {
            return;
        }

        $finance = User::where('role', 'finance')->value('id');

        foreach ([
            ['Oktober 2026', 2026, 10, '2026-09-26', '2026-10-25', '2026-10-25', 'TRF-2026-1025'],
            ['November 2026', 2026, 11, '2026-10-26', '2026-11-25', '2026-11-25', 'TRF-2026-1125'],
            ['Desember 2026', 2026, 12, '2026-11-26', '2026-12-25', '2026-12-25', null],
        ] as [$name, $year, $month, $attStart, $attEnd, $payDate, $ref]) {
            $period = PayrollPeriod::firstOrCreate(
                ['year' => $year, 'month' => $month],
                [
                    'name' => $name,
                    'pay_date' => $payDate,
                    'attendance_start_date' => $attStart,
                    'attendance_end_date' => $attEnd,
                ]
            );
            if (! $period->attendance_start_date || ! $period->attendance_end_date) {
                $period->update([
                    'attendance_start_date' => $attStart,
                    'attendance_end_date' => $attEnd,
                ]);
            }
            if ($period->items()->exists() || ! $ref) {
                continue;
            }

            try {
                $payroll->calculate($period);
                foreach ($period->items as $item) {
                    SalaryPayment::create([
                        'payroll_item_id' => $item->id,
                        'amount' => $item->net,
                        'paid_on' => $payDate,
                        'method' => 'Transfer Bank',
                        'reference' => $ref,
                        'confirmed_by' => $finance,
                    ]);
                    $item->update(['payment_status' => 'Dibayar']);
                }
                $period->update(['status' => 'Dibayar']);
            } catch (\Throwable $e) {
                // Jangan hentikan seeder jika data absensi/lembur periode ini belum tersedia
                continue;
            }
        }
    }
}
