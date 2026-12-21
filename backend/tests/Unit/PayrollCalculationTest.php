<?php

namespace Tests\Unit;

use App\Services\PayrollCalculation;
use PHPUnit\Framework\TestCase;

class PayrollCalculationTest extends TestCase
{
    public function test_weekdays_and_weekends_are_calculated_separately(): void
    {
        $result = PayrollCalculation::attendancePay([
            ['date' => '2027-01-04', 'rate' => 100000], // Senin
            ['date' => '2027-01-05', 'rate' => 100000], // Selasa
            ['date' => '2027-01-09', 'rate' => 100000], // Sabtu
            ['date' => '2027-01-10', 'rate' => 100000], // Minggu
        ]);

        $this->assertSame(200000, $result['weekday']);
        $this->assertSame(200000, $result['weekend']);
    }

    public function test_attendance_pay_supports_different_daily_rates(): void
    {
        $result = PayrollCalculation::attendancePay([
            ['date' => '2027-01-04', 'rate' => 85269],
            ['date' => '2027-01-09', 'rate' => 115000],
        ]);

        $this->assertSame(85269, $result['weekday']);
        $this->assertSame(115000, $result['weekend']);
    }

    public function test_workbook_overtime_calculates_all_four_categories(): void
    {
        $weekdayRate = 84831.54;
        $hours = 2.0;

        $this->assertSame(
            25498,
            PayrollCalculation::workbookOvertimeAmount('KKB', $hours, $weekdayRate)
        );

        $this->assertSame(
            21208,
            PayrollCalculation::workbookOvertimeAmount('TB', $hours, $weekdayRate)
        );

        $this->assertSame(
            50997,
            PayrollCalculation::workbookOvertimeAmount('WAJIB_KKB', $hours, $weekdayRate)
        );

        $this->assertSame(
            42416,
            PayrollCalculation::workbookOvertimeAmount('WAJIB_TB', $hours, $weekdayRate)
        );
    }

    public function test_workbook_overtime_rejects_unknown_category(): void
    {
        $this->expectException(\InvalidArgumentException::class);

        PayrollCalculation::workbookOvertimeAmount('UNKNOWN', 2, 84831.54);
    }

    public function test_allowance_and_adjustments_are_included_in_gross(): void
    {
        $result = PayrollCalculation::summarizeLines([
            ['name' => 'Gaji Pokok', 'type' => 'Earning', 'amount' => 200000],
            ['name' => 'Lembur Akhir Pekan', 'type' => 'Earning', 'amount' => 200000],
            ['name' => 'Tunjangan Telepon', 'type' => 'Earning', 'amount' => 50000],
            ['name' => 'Bonus Produksi', 'type' => 'Earning', 'amount' => 750000],
            ['name' => 'Potongan', 'type' => 'Deduction', 'amount' => 100000],
        ]);

        $this->assertSame(1200000, $result['gross']);
        $this->assertSame(100000, $result['deduction']);
        $this->assertSame(1100000, $result['net']);
    }

    public function test_deduction_only_lines_reduce_take_home_pay(): void
    {
        $result = PayrollCalculation::summarizeLines([
            ['name' => 'Gaji Pokok', 'type' => 'Earning', 'amount' => 500000],
            ['name' => 'PPh 21', 'type' => 'Deduction', 'amount' => 50000],
            ['name' => 'Kasbon', 'type' => 'Deduction', 'amount' => 100000],
        ]);

        $this->assertSame(500000, $result['gross']);
        $this->assertSame(150000, $result['deduction']);
        $this->assertSame(350000, $result['net']);
    }

    public function test_positive_pph21_adjustment_remains_a_deduction(): void
    {
        $line = PayrollCalculation::adjustmentLine(
            'PPh 21',
            500000,
            'Deduction'
        );

        $this->assertSame([
            'name' => 'PPh 21',
            'type' => 'Deduction',
            'amount' => 500000,
            'source' => 'Penyesuaian',
        ], $line);
    }

    public function test_positive_bonus_adjustment_is_an_earning(): void
    {
        $line = PayrollCalculation::adjustmentLine(
            'Bonus Produksi',
            500000,
            null
        );

        $this->assertSame('Earning', $line['type']);
        $this->assertSame(500000, $line['amount']);
    }

    public function test_negative_manual_adjustment_is_a_deduction(): void
    {
        $line = PayrollCalculation::adjustmentLine(
            'Potongan Absensi',
            -150000,
            null
        );

        $this->assertSame('Deduction', $line['type']);
        $this->assertSame(150000, $line['amount']);
    }

    public function test_zero_adjustment_is_ignored(): void
    {
        $this->assertNull(
            PayrollCalculation::adjustmentLine('Bonus', 0, 'Earning')
        );
    }

    public function test_empty_lines_return_zero_totals(): void
    {
        $this->assertSame(
            ['gross' => 0, 'deduction' => 0, 'net' => 0],
            PayrollCalculation::summarizeLines([])
        );
    }

    public function test_workbook_allows_kasbon_as_deduction_only(): void
    {
        $line = PayrollCalculation::workbookAdjustmentLine('Kasbon', 100000);

        $this->assertSame([
            'name' => 'Kasbon',
            'type' => 'Deduction',
            'amount' => 100000,
            'source' => 'Penyesuaian',
        ], $line);

        $negative = PayrollCalculation::workbookAdjustmentLine('Kasbon', -50000);

        $this->assertSame(50000, $negative['amount']);
        $this->assertSame('Deduction', $negative['type']);
    }

    public function test_non_workbook_adjustments_are_held(): void
    {
        $this->assertNull(
            PayrollCalculation::workbookAdjustmentLine('PPh 21', 500000)
        );

        $this->assertNull(
            PayrollCalculation::workbookAdjustmentLine('Bonus Produksi', 500000)
        );

        $this->assertNull(
            PayrollCalculation::workbookAdjustmentLine('Tunjangan Proyek', 750000)
        );
    }

}

