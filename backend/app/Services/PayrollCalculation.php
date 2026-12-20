<?php

namespace App\Services;

use Illuminate\Support\Carbon;

class PayrollCalculation
{
    /**
     * Tarif hari kerja workbook (F7/F8): rata-rata tarif harian bulanan
     * (tarif harian x 26) yang dibagi 30 hari dan 31 hari.
     */
    public static function weekdayRate(float $dailyRate): float
    {
        $monthly = $dailyRate * 26;

        return (($monthly / 30) + ($monthly / 31)) / 2;
    }

    /**
     * Nilai harian final sesuai F10 workbook:
     * WS memakai tarif baris KKB (F7), LK memakai tarif baris TB (F8),
     * dan Sabtu/Minggu bernilai dua kali (G7/G8).
     */
    public static function dayPayRate(
        float $kkbDaily,
        float $tbDaily,
        string $location,
        bool $weekend
    ): float {
        $rate = match ($location) {
            'WS' => self::weekdayRate($kkbDaily),
            'LK' => self::weekdayRate($tbDaily),
            default => throw new \InvalidArgumentException(
                'Lokasi payroll tidak valid: '.$location
            ),
        };

        return $weekend ? $rate * 2 : $rate;
    }

    /**
     * Jumlah upah harian tanpa pembulatan, seperti SUMIFS pada workbook.
     * Nilai Sabtu/Minggu sudah final dari dayPayRate().
     */
    public static function attendancePayExact(array $days): array
    {
        $weekdayPay = 0.0;
        $weekendPay = 0.0;

        foreach ($days as $day) {
            $rate = (float) $day['rate'];

            if (Carbon::parse($day['date'])->isWeekend()) {
                $weekendPay += $rate;
            } else {
                $weekdayPay += $rate;
            }
        }

        return [
            'weekday' => $weekdayPay,
            'weekend' => $weekendPay,
        ];
    }

    /**
     * Versi bulat dari attendancePayExact() (dibulatkan setelah dijumlah).
     */
    public static function attendancePay(array $days): array
    {
        $exact = self::attendancePayExact($days);

        return [
            'weekday' => (int) round($exact['weekday']),
            'weekend' => (int) round($exact['weekend']),
        ];
    }

    /**
     * Membuat baris penyesuaian berdasarkan jenis komponen.
     * Jenis komponen aktif lebih diutamakan daripada tanda nominal.
     */
    public static function adjustmentLine(
        string $component,
        int $amount,
        ?string $componentType
    ): ?array {
        if ($amount === 0) {
            return null;
        }

        return [
            'name' => $component,
            'type' => $componentType ?? ($amount > 0 ? 'Earning' : 'Deduction'),
            'amount' => abs($amount),
            'source' => 'Penyesuaian',
        ];
    }

    /**
     * Penyesuaian yang diizinkan oleh workbook: Kasbon saja.
     * Nominal selalu menjadi potongan, terlepas dari tanda input.
     */
    public static function workbookAdjustmentLine(
        string $component,
        int $amount
    ): ?array {
        if (trim($component) !== 'Kasbon' || $amount === 0) {
            return null;
        }

        return [
            'name' => 'Kasbon',
            'type' => 'Deduction',
            'amount' => abs($amount),
            'source' => 'Penyesuaian',
        ];
    }

    /**
     * Menghitung nominal lembur sesuai empat kategori workbook (tanpa pembulatan).
     */
    public static function workbookOvertimeRaw(
        string $type,
        float $hours,
        float $weekdayRate
    ): float {
        if ($hours <= 0) {
            return 0.0;
        }

        $rate = match ($type) {
            'KKB', 'TB' => $weekdayRate,
            'WAJIB_KKB', 'WAJIB_TB' => $weekdayRate * 2,
            default => throw new \InvalidArgumentException(
                'Kategori lembur tidak valid: '.$type
            ),
        };

        return match ($type) {
            'KKB', 'WAJIB_KKB' => ($hours / 173) * 26 * $rate,
            'TB', 'WAJIB_TB' => ($hours / 8) * $rate,
        };
    }

    /**
     * Versi bulat dari workbookOvertimeRaw().
     */
    public static function workbookOvertimeAmount(
        string $type,
        float $hours,
        float $weekdayRate
    ): int {
        return (int) round(
            self::workbookOvertimeRaw($type, $hours, $weekdayRate)
        );
    }

    /**
     * Total mengikuti workbook: dijumlah tanpa pembulatan, lalu dibulatkan
     * ke rupiah (Excel hanya menampilkan rupiah bulat pada format angka).
     */
    public static function workbookTotals(
        float $exactEarnings,
        float $exactDeductions
    ): array {
        return [
            'gross' => (int) round($exactEarnings),
            'deduction' => (int) round($exactDeductions),
            'net' => (int) round($exactEarnings - $exactDeductions),
        ];
    }

    /**
     * Merangkum pendapatan, potongan, dan take-home pay.
     */
    public static function summarizeLines(array $lines): array
    {
        $gross = 0;
        $deduction = 0;

        foreach ($lines as $line) {
            $amount = (int) $line['amount'];

            if ($line['type'] === 'Earning') {
                $gross += $amount;
            } elseif ($line['type'] === 'Deduction') {
                $deduction += $amount;
            }
        }

        return [
            'gross' => $gross,
            'deduction' => $deduction,
            'net' => $gross - $deduction,
        ];
    }
}
