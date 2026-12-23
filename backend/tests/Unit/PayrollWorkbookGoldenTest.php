<?php

namespace Tests\Unit;

use App\Services\PayrollCalculation;
use PHPUnit\Framework\TestCase;

/**
 * Angka acuan diambil dari workbook PERHITUNGAN GAJI (sheet COBA,
 * periode 26 Des 2026 - 25 Jan 2027), karyawan ALFA dan YOGA.
 */
class PayrollWorkbookGoldenTest extends TestCase
{
    private function pay(array $days, float $kkb, float $tb): array
    {
        $rows = [];

        foreach ($days as [$date, $location]) {
            $weekend = in_array(
                date('N', strtotime($date)),
                [6, 7],
                false
            );

            $rows[] = [
                'date' => $date,
                'rate' => PayrollCalculation::dayPayRate(
                    $kkb,
                    $tb,
                    $location,
                    $weekend
                ),
            ];
        }

        return PayrollCalculation::attendancePayExact($rows);
    }

    private function alfaDays(): array
    {
        return [
            ['2026-12-26', 'WS'],
            ['2026-12-28', 'LK'],
            ['2026-12-29', 'LK'],
            ['2026-12-30', 'WS'],
            ['2026-12-31', 'LK'],
            ['2027-01-01', 'WS'],
            ['2027-01-02', 'LK'],
            ['2027-01-04', 'WS'],
            ['2027-01-05', 'WS'],
            ['2027-01-06', 'WS'],
            ['2027-01-07', 'WS'],
            ['2027-01-08', 'WS'],
            ['2027-01-11', 'LK'],
            ['2027-01-12', 'LK'],
            ['2027-01-13', 'LK'],
            ['2027-01-14', 'LK'],
            ['2027-01-15', 'LK'],
            ['2027-01-18', 'WS'],
            ['2027-01-19', 'WS'],
            ['2027-01-20', 'WS'],
            ['2027-01-21', 'WS'],
            ['2027-01-22', 'WS'],
            ['2027-01-25', 'LK'],
        ];
    }

    private function yogaDays(): array
    {
        return [
            ['2026-12-26', 'WS'],
            ['2026-12-28', 'WS'],
            ['2026-12-29', 'WS'],
            ['2026-12-30', 'WS'],
            ['2026-12-31', 'WS'],
            ['2027-01-01', 'WS'],
            ['2027-01-02', 'WS'],
            ['2027-01-04', 'WS'],
            ['2027-01-05', 'WS'],
            ['2027-01-06', 'WS'],
            ['2027-01-07', 'WS'],
            ['2027-01-08', 'WS'],
            ['2027-01-09', 'WS'],
            ['2027-01-11', 'WS'],
            ['2027-01-12', 'WS'],
            ['2027-01-13', 'WS'],
            ['2027-01-14', 'WS'],
            ['2027-01-15', 'WS'],
            ['2027-01-16', 'WS'],
            ['2027-01-18', 'WS'],
            ['2027-01-19', 'WS'],
            ['2027-01-20', 'WS'],
            ['2027-01-21', 'WS'],
            ['2027-01-22', 'WS'],
            ['2027-01-23', 'WS'],
            ['2027-01-25', 'WS'],
        ];
    }

    public function test_base_rates_match_workbook_f7_f8_g7_g8(): void
    {
        // ALFA: D4 = 100.000, D5 = 130.000
        $this->assertEqualsWithDelta(85268.8172043, PayrollCalculation::weekdayRate(100000), 0.001);
        $this->assertEqualsWithDelta(110849.4623656, PayrollCalculation::weekdayRate(130000), 0.001);

        // YOGA: BC4 = 115.000, BC5 = BC4 * 1,41
        $this->assertEqualsWithDelta(98059.1397849, PayrollCalculation::weekdayRate(115000), 0.001);
        $this->assertEqualsWithDelta(138263.3870968, PayrollCalculation::weekdayRate(115000 * 1.41), 0.001);
    }

    public function test_ws_uses_kkb_row_and_lk_uses_tb_row_and_weekend_is_doubled(): void
    {
        $this->assertEqualsWithDelta(85268.8172043, PayrollCalculation::dayPayRate(100000, 130000, 'WS', false), 0.001);
        $this->assertEqualsWithDelta(110849.4623656, PayrollCalculation::dayPayRate(100000, 130000, 'LK', false), 0.001);
        $this->assertEqualsWithDelta(170537.6344086, PayrollCalculation::dayPayRate(100000, 130000, 'WS', true), 0.001);
        $this->assertEqualsWithDelta(221698.9247312, PayrollCalculation::dayPayRate(100000, 130000, 'LK', true), 0.001);
    }

    public function test_unknown_location_is_rejected(): void
    {
        $this->expectException(\InvalidArgumentException::class);

        PayrollCalculation::dayPayRate(100000, 130000, 'XX', false);
    }

    public function test_alfa_gaji_pokok_and_weekend_match_workbook(): void
    {
        $pay = $this->pay($this->alfaDays(), 100000, 130000);

        $this->assertEqualsWithDelta(2020870.9677419353, $pay['weekday'], 0.01);
        $this->assertEqualsWithDelta(392236.5591397849, $pay['weekend'], 0.01);
    }

    public function test_yoga_gaji_pokok_and_weekend_match_workbook(): void
    {
        $pay = $this->pay($this->yogaDays(), 115000, 115000 * 1.41);

        $this->assertEqualsWithDelta(2059241.935483872, $pay['weekday'], 0.01);
        $this->assertEqualsWithDelta(980591.3978494623, $pay['weekend'], 0.01);
    }

    public function test_alfa_take_home_pay_matches_workbook_f54(): void
    {
        $pay = $this->pay($this->alfaDays(), 100000, 130000);

        $kkb = PayrollCalculation::weekdayRate(100000);
        $tb = PayrollCalculation::weekdayRate(130000);

        // M42=4 (KKB), N42=2 (TB), O42=1 (wajib KKB), P42=2 (wajib TB)
        $overtime = PayrollCalculation::workbookOvertimeRaw('KKB', 4, $kkb)
            + PayrollCalculation::workbookOvertimeRaw('TB', 2, $tb)
            + PayrollCalculation::workbookOvertimeRaw('WAJIB_KKB', 1, $kkb)
            + PayrollCalculation::workbookOvertimeRaw('WAJIB_TB', 2, $tb);

        $earnings = $pay['weekday'] + $pay['weekend'] + $overtime
            + 50000          // telepon
            + 3 * 50000      // supir (Q42 = 3)
            + 3 * 100000;    // luar pulau (R42 = 3)

        $this->assertEqualsWithDelta(3073134.424140717, $earnings, 0.01);

        $totals = PayrollCalculation::workbookTotals($earnings, 0);

        $this->assertSame((int) round(3073134.424140717), $totals['net']);
    }

    public function test_kasbon_reduces_take_home_pay_only(): void
    {
        $totals = PayrollCalculation::workbookTotals(3073134.42, 100000);

        $this->assertSame(3073134, $totals['gross']);
        $this->assertSame(100000, $totals['deduction']);
        $this->assertSame(2973134, $totals['net']);
    }
}
