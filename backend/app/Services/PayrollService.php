<?php

namespace App\Services;

use App\Models\Employee;
use App\Models\PayrollPeriod;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class PayrollService
{
    private const TELEPHONE_ALLOWANCE = 50000;
    private const CONTRACT_3_MONTH_BASE = 2639518;
    private const CONTRACT_3_MONTH_FACTOR = 0.80;
    private const TB_FACTOR = 1.41;

    private const OVERTIME_TYPES = [
        'KKB' => 'Jam Lembur KKB',
        'TB' => 'Jam Lembur TB',
        'WAJIB_KKB' => 'Jam Lembur Wajib KKB',
        'WAJIB_TB' => 'Jam Lembur Wajib TB',
    ];

    public function calculate(PayrollPeriod $period): int
    {
        return DB::transaction(function () use ($period) {
            $p = PayrollPeriod::whereKey($period->id)
                ->lockForUpdate()
                ->firstOrFail();

            abort_unless(
                $p->status === 'Draft',
                422,
                'Snapshot payroll sudah dibuat. Periode tidak dapat dihitung ulang.'
            );

            $employees = Employee::where('status', 'Aktif')
                ->with(['profile', 'position'])
                ->orderBy('code')
                ->get();

            abort_unless(
                Schema::hasTable('payroll_settings')
                && Schema::hasColumn('employee_profiles', 'bpjs_tk_member'),
                422,
                'Pengaturan BPJS Ketenagakerjaan belum tersedia. Terapkan migration payroll_settings terlebih dahulu.'
            );

            $settings = DB::table('payroll_settings')->pluck('value', 'key');
            $setting = fn (string $key): ?float => $settings->get($key) === null
                ? null
                : (float) $settings->get($key);

            $missingSettings = array_filter(
                ['jp_wage_cap', 'jkk_rate', 'jkm_rate'],
                fn (string $key) => $setting($key) === null
            );
            if ($missingSettings !== []) {
                \Illuminate\Support\Facades\Log::warning(
                    'Payroll: pengaturan BPJS belum diisi admin (tidak dihitung): '
                    .implode(', ', $missingSettings)
                );
            }

            // Tunjangan Leader: hanya jabatan yang diawali "Leader" (Wakil Leader tidak).
            $leaderAllowance = 350000;

            // Periode workbook: tanggal 26 bulan sebelumnya s.d. tanggal 25.
            $startDate = Carbon::create($p->year, $p->month, 1)
                ->subMonth()
                ->setDay(26);
            $endDate = Carbon::create($p->year, $p->month, 25);

            $attendances = DB::table('attendances')
                ->whereBetween('date', [
                    $startDate->toDateString(),
                    $endDate->toDateString(),
                ])
                ->orderBy('date')
                ->get()
                ->groupBy('employee_id');

            abort_unless(
                Schema::hasTable('attendance_payroll_inputs'),
                422,
                'Tabel input SPR/LP belum tersedia. Terapkan migration input SPR/LP sebelum menghitung payroll.'
            );

            $payrollInputs = DB::table('attendance_payroll_inputs')
                ->whereBetween('date', [
                    $startDate->toDateString(),
                    $endDate->toDateString(),
                ])
                ->orderBy('date')
                ->get()
                ->groupBy('employee_id');

            $overtimeRows = collect();

            if (Schema::hasColumns('overtimes', [
                'employee_id',
                'work_date',
                'hours',
                'status',
            ])) {
                $overtimeRows = DB::table('overtimes')
                    ->where('status', 'Disetujui')
                    ->whereBetween('work_date', [
                        $startDate->toDateString(),
                        $endDate->toDateString(),
                    ])
                    ->orderBy('work_date')
                    ->get();

                if ($overtimeRows->isNotEmpty()) {
                    abort_unless(
                        Schema::hasColumn('overtimes', 'overtime_type'),
                        422,
                        'Kolom kategori lembur belum tersedia. Migration kategori lembur perlu diterapkan sebelum payroll dihitung.'
                    );

                    foreach ($overtimeRows as $row) {
                        abort_unless(
                            isset(self::OVERTIME_TYPES[$row->overtime_type ?? '']),
                            422,
                            'Kategori lembur belum diisi atau tidak valid untuk '
                            .'karyawan ID '.$row->employee_id
                            .' tanggal '.$row->work_date
                            .'. HRD harus menentukan kategorinya terlebih dahulu.'
                        );
                    }
                }
            }

            $overtimes = $overtimeRows->groupBy('employee_id');

            // Workbook hanya mengatur Kasbon sebagai potongan manual.
            $adjustments = DB::table('salary_adjustments')
                ->where('payroll_period_id', $p->id)
                ->where('status', 'Disetujui')
                ->where('component', 'Kasbon')
                ->orderBy('id')
                ->get()
                ->groupBy('employee_id');

            // Validasi profil bagi karyawan yang memiliki absensi atau lembur.
            foreach ($employees as $employee) {
                $hasAttendance = $attendances
                    ->get($employee->id, collect())
                    ->isNotEmpty();

                $hasOvertime = $overtimes
                    ->get($employee->id, collect())
                    ->isNotEmpty();

                $hasPayrollInput = $payrollInputs
                    ->get($employee->id, collect())
                    ->isNotEmpty();

                if (!$hasAttendance && !$hasOvertime && !$hasPayrollInput) {
                    continue;
                }

                // Tarif dipilih lewat lokasi (WS/LK) seperti workbook; kategori
                // tidak lagi menentukan tarif. Tarif harian diambil dari data
                // karyawan, atau dari skema kontrak bila belum diisi.
                abort_unless(
                    in_array($employee->payroll_location, ['WS', 'LK'], true)
                    && (
                        $this->hasOwnDailyRates($employee)
                        || in_array($employee->payroll_scheme, [
                            'Kontrak 1 Tahun',
                            'Kontrak 3 Bulan',
                        ], true)
                    ),
                    422,
                    'Profil payroll belum lengkap untuk '.$employee->code
                    .' - '.$employee->name
                    .' (isi tarif harian KKB/TB atau skema kontrak, dan lokasi WS/LK)'
                );
            }

            $p->items()->delete();
            $count = 0;

            foreach ($employees as $employee) {
                $rows = $attendances->get($employee->id, collect());
                $employeeAdjustments = $adjustments->get(
                    $employee->id,
                    collect()
                );
                $employeeOvertimes = $overtimes->get(
                    $employee->id,
                    collect()
                );
                $employeePayrollInputs = $payrollInputs->get(
                    $employee->id,
                    collect()
                );

                $overtimeHours = (float) $employeeOvertimes->sum('hours');

                if (
                    $rows->isEmpty()
                    && $employeeAdjustments->isEmpty()
                    && $employeeOvertimes->isEmpty()
                    && $employeePayrollInputs->isEmpty()
                ) {
                    continue;
                }

                $payableDays = [];
                $lines = [];

                foreach ($rows as $attendance) {
                    abort_if(
                        empty($attendance->clock_in)
                        || empty($attendance->clock_out),
                        422,
                        'Absensi belum lengkap untuk '.$employee->code
                        .' tanggal '.$attendance->date
                        .'. Lengkapi jam masuk dan jam pulang terlebih dahulu.'
                    );

                    $location = $attendance->payroll_location
                        ?: $employee->payroll_location;

                    abort_unless(
                        in_array($location, ['WS', 'LK'], true),
                        422,
                        'Lokasi payroll absensi tidak valid untuk '
                        .$employee->code.' tanggal '.$attendance->date
                    );

                    [$kkbDaily, $tbDaily] = $this->employeeDailyRates($employee);

                    // Nilai harian final (F10): WS=F7, LK=F8, akhir pekan 2x.
                    $payableDays[] = [
                        'date' => $attendance->date,
                        'rate' => PayrollCalculation::dayPayRate(
                            $kkbDaily,
                            $tbDaily,
                            $location,
                            Carbon::parse($attendance->date)->isWeekend()
                        ),
                    ];
                }

                $exactPay = PayrollCalculation::attendancePayExact($payableDays);
                $weekdayPay = (int) round($exactPay['weekday']);

                $exactEarnings = 0.0;
                $exactDeductions = 0.0;

                // Setiap baris disimpan dalam rupiah bulat, sedangkan total
                // dihitung dari nilai tanpa pembulatan seperti workbook.
                $addLine = function (
                    string $name,
                    string $type,
                    float $exactAmount,
                    string $source
                ) use (&$lines, &$exactEarnings, &$exactDeductions): void {
                    $amount = (int) round($exactAmount);

                    if ($amount <= 0) {
                        return;
                    }

                    $lines[] = [
                        'name' => $name,
                        'type' => $type,
                        'amount' => $amount,
                        'source' => $source,
                    ];

                    if ($type === 'Earning') {
                        $exactEarnings += $exactAmount;
                    } else {
                        $exactDeductions += $exactAmount;
                    }
                };

                $addLine('Gaji Pokok', 'Earning', $exactPay['weekday'], 'Komponen');
                $addLine('Lembur Akhir Pekan', 'Earning', $exactPay['weekend'], 'Komponen');
                $addLine(
                    'Tunjangan Telepon',
                    'Earning',
                    (float) self::TELEPHONE_ALLOWANCE,
                    'Komponen'
                );

                // Tunjangan Leader: tetap tiap bulan, hanya jabatan "Leader ...".
                $isLeader = str_starts_with(
                    trim((string) optional($employee->position)->title),
                    'Leader'
                );
                $leaderPay = $isLeader ? (float) $leaderAllowance : 0.0;
                $addLine('Tunjangan Leader', 'Earning', $leaderPay, 'Komponen');

                // SPR x Rp50.000 dan LP x Rp100.000 (input bilangan bulat).
                $sprTotal = (float) $employeePayrollInputs->sum('spr');
                $lpTotal = (float) $employeePayrollInputs->sum('lp');

                $addLine('Tunjangan Supir (SPR)', 'Earning', $sprTotal * 50000, 'Komponen');
                $addLine('Tunjangan Luar Pulau (LP)', 'Earning', $lpTotal * 100000, 'Komponen');

                // Empat jenis lembur memakai tarif karyawan itu sendiri:
                // KKB = F7 (baris KKB), TB = F8 (baris TB), wajib = 2x.
                if ($employeeOvertimes->isNotEmpty()) {
                    $hoursByType = $employeeOvertimes->groupBy('overtime_type');
                    [$kkbDaily, $tbDaily] = $this->employeeDailyRates($employee);

                    foreach (self::OVERTIME_TYPES as $type => $label) {
                        $hours = (float) $hoursByType
                            ->get($type, collect())
                            ->sum('hours');

                        if ($hours <= 0) {
                            continue;
                        }

                        $weekdayRate = PayrollCalculation::weekdayRate(
                            str_ends_with($type, 'TB') ? $tbDaily : $kkbDaily
                        );

                        $addLine(
                            $label,
                            'Earning',
                            PayrollCalculation::workbookOvertimeRaw(
                                $type,
                                $hours,
                                $weekdayRate
                            ),
                            'Komponen'
                        );
                    }
                }

                foreach ($employeeAdjustments as $adjustment) {
                    $line = PayrollCalculation::workbookAdjustmentLine(
                        $adjustment->component,
                        (int) $adjustment->amount
                    );

                    if ($line !== null) {
                        $addLine(
                            $line['name'],
                            $line['type'],
                            (float) $line['amount'],
                            $line['source']
                        );
                    }
                }

                // BPJS Ketenagakerjaan: hanya karyawan Tetap yang ditandai admin.
                // Dasar upah = Gaji Pokok + Tunjangan Leader + Tunjangan Telepon.
                // Iuran yang pengaturannya belum diisi admin tidak dihitung.
                $employerContribution = 0;
                $isBpjsMember = $employee->employment_type === 'Tetap'
                    && (bool) optional($employee->profile)->bpjs_tk_member;

                if ($isBpjsMember) {
                    $wageBase = $exactPay['weekday']
                        + $leaderPay
                        + (float) self::TELEPHONE_ALLOWANCE;
                    $rate = fn (string $key): float => ($setting($key) ?? 0.0) / 100;
                    $jpCap = $setting('jp_wage_cap');
                    $employerExact = 0.0;

                    $addLine('BPJS JHT (karyawan)', 'Deduction', $wageBase * $rate('jht_employee'), 'Komponen');
                    $employerExact += $wageBase * $rate('jht_employer');

                    if ($jpCap !== null) {
                        $jpBase = min($wageBase, $jpCap);
                        $addLine('BPJS JP (karyawan)', 'Deduction', $jpBase * $rate('jp_employee'), 'Komponen');
                        $employerExact += $jpBase * $rate('jp_employer');
                    }

                    $employerExact += $wageBase * $rate('jkk_rate');
                    $employerExact += $wageBase * $rate('jkm_rate');
                    $employerContribution = (int) round($employerExact);
                }

                $totals = PayrollCalculation::workbookTotals(
                    $exactEarnings,
                    $exactDeductions
                );
                $gross = $totals['gross'];
                $deduction = $totals['deduction'];
                $net = $totals['net'];

                abort_if(
                    $deduction > $gross,
                    422,
                    'Potongan melebihi pendapatan untuk '
                    .$employee->code.' - '.$employee->name
                );

                $item = $p->items()->create([
                    'employee_id' => $employee->id,
                    'base' => $weekdayPay,
                    'gross' => $gross,
                    'deduction' => $deduction,
                    'employer_contribution' => $employerContribution,
                    'net' => $net,
                    'overtime_hours' => $overtimeHours,
                ]);

                $item->lines()->createMany($lines);
                $count++;
            }

            // Periode kosong jangan dikunci 'Dihitung': tetap Draft agar bisa dihitung ulang.
            abort_if(
                $count === 0,
                422,
                'Tidak ada absensi, lembur, atau penyesuaian pada periode ini. Payroll belum bisa dihitung.'
            );

            $p->status = 'Dihitung';
            $p->calculated_at = now();
            $p->save();

            return $count;
        });
    }

    private function hasOwnDailyRates(Employee $employee): bool
    {
        return (float) $employee->payroll_kkb_daily_rate > 0
            && (float) $employee->payroll_tb_daily_rate > 0;
    }

    /**
     * Tarif harian dasar [KKB, TB] milik karyawan (D4/D5 workbook).
     * Bila belum diisi, dipakai tarif standar skema kontrak.
     */
    private function employeeDailyRates(Employee $employee): array
    {
        if ($this->hasOwnDailyRates($employee)) {
            return [
                (float) $employee->payroll_kkb_daily_rate,
                (float) $employee->payroll_tb_daily_rate,
            ];
        }

        return $this->contractDailyRates($employee->payroll_scheme);
    }

    private function contractDailyRates(string $scheme): array
    {
        if ($scheme === 'Kontrak 1 Tahun') {
            return [100000, 130000];
        }

        if ($scheme === 'Kontrak 3 Bulan') {
            $kkb = (
                self::CONTRACT_3_MONTH_BASE
                * self::CONTRACT_3_MONTH_FACTOR
            ) / 26;

            return [$kkb, $kkb * self::TB_FACTOR];
        }

        abort(422, 'Skema kontrak tidak dikenal: '.$scheme);
    }
}
