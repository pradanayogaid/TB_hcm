<?php

namespace App\Services;

use App\Models\Employee;
use App\Models\PayrollPeriod;
use App\Models\SalaryComponent;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Menghitung gaji satu periode dari komponen aktif + penyesuaian yang sudah Disetujui.
 * Tidak ada rumus pajak/BPJS di kode: semuanya berasal dari data komponen (bisa diubah HRD) atau penyesuaian manual.
 */
class PayrollService
{
    public function calculate(PayrollPeriod $period): int
    {
        return DB::transaction(function () use ($period) {
            $p = PayrollPeriod::whereKey($period->id)->lockForUpdate()->firstOrFail();

            abort_unless(
                $p->status === 'Draft',
                422,
                'Snapshot payroll sudah dibuat. Periode tidak dapat dihitung ulang.'
            );
            $components = SalaryComponent::where('status', 'Aktif')->orderBy('sort_order')->orderBy('id')->get();
            $adjustments = DB::table('salary_adjustments')->where('payroll_period_id', $p->id)
                ->where('status', 'Disetujui')->orderBy('id')->get()->groupBy('employee_id');
            // jam lembur disetujui bulan itu: informasi saja, bukan tarif lembur (di luar MVP)
            $overtime = Schema::hasColumns('overtimes', ['employee_id', 'work_date', 'hours', 'status'])
                ? DB::table('overtimes')->where('status', 'Disetujui')
                    ->whereYear('work_date', $p->year)->whereMonth('work_date', $p->month)
                    ->selectRaw('employee_id, sum(hours) as total')->groupBy('employee_id')->pluck('total', 'employee_id')
                : collect();
            $employees = Employee::where('status', 'Aktif')->where('base_salary', '>', 0)->orderBy('code')->get();

            $p->items()->delete();
            $problems = [];

            foreach ($employees as $e) {
                $base = (int) $e->base_salary;
                $lines = [];

                foreach ($components as $c) {
                    if (!in_array($c->type, ['Earning', 'Deduction'], true)) {
                        abort(422, 'Tipe komponen gaji tidak valid: '.$c->name);
                    }

                    if ($c->calc === 'Manual') {
                        continue;
                    }

                    $amount = match ($c->calc) {
                        'Gaji Pokok' => $base,
                        'Tetap' => (int) round((float) $c->value),
                        'Persen' => (int) round($base * (float) $c->value / 100),
                        default => throw new \RuntimeException(
                            'Metode perhitungan tidak dikenal pada komponen: '.$c->name
                        ),
                    };

                    abort_if($amount < 0, 422, 'Nilai komponen tidak boleh negatif: '.$c->name);

                    $lines[] = [
                        'name' => $c->name,
                        'type' => $c->type,
                        'amount' => $amount,
                        'source' => 'Komponen',
                    ];
                }

                abort_if(
                    !collect($lines)->contains(fn ($line) => $line['name'] === 'Gaji Pokok'),
                    422,
                    'Komponen Gaji Pokok aktif tidak ditemukan.'
                );

                foreach ($adjustments->get($e->id, collect()) as $a) {
                    if ((int) $a->amount !== 0) {
                        $lines[] = [
                            'name' => $a->component,
                            'type' => SalaryComponent::where('name', $a->component)->value('type')
                                ?? ($a->amount > 0 ? 'Earning' : 'Deduction'),
                            'amount' => abs((int) $a->amount),
                            'source' => 'Penyesuaian',
                        ];
                    }
                }

                $gross = (int) collect($lines)->where('type', 'Earning')->sum('amount');
                $deduction = (int) collect($lines)->where('type', 'Deduction')->sum('amount');
                $employerContribution = (int) ($e->employer_contribution ?? 250000);
                if ($deduction > $gross) {
                    $problems[] = $e->name;
                    continue;
                }

                $item = $p->items()->create([
                    'employee_id' => $e->id, 'base' => $base, 'gross' => $gross, 'deduction' => $deduction,
                    'employer_contribution' => $employerContribution,
                    'net' => $gross - $deduction, 'overtime_hours' => $overtime[$e->id] ?? 0,
                ]);
                $item->lines()->createMany($lines);
            }

            abort_if($problems, 422, 'Potongan melebihi pendapatan untuk: '.implode(', ', $problems));

            $p->status = 'Dihitung';
            $p->calculated_at = now();
            $p->save();

            return $employees->count();
        });
    }
}
