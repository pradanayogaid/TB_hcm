<?php

namespace App\Http\Controllers\Concerns;

use App\Models\Employee;
use App\Models\PayrollPeriod;

/** Aturan HCM Tekber yang dipakai bersama timesheet dan lembur (tahap C). */
trait FollowsHcmRules
{
    /**
     * Periode payroll terkunci = periode tanggal itu sudah dihitung/dibayar (setara snapshot batch di HCM).
     * ASUMSI tahap C: Draft = terbuka; Dihitung/Dibayar = terkunci. Akan disesuaikan saat payroll batch (tahap D).
     */
    protected function periodLocked(string $ymd): bool
    {
        $period = PayrollPeriod::where('year', (int) substr($ymd, 0, 4))
            ->where('month', (int) substr($ymd, 5, 2))
            ->first();

        if (! $period) {
            return false;
        }

        if ($period->status === 'Dibayar') {
            return true;
        }

        return \App\Models\PayrollBatch::where('payroll_period_id', $period->id)->exists();
    }

    // HCM memakai kode karyawan (EMP-001), bukan id database.
    // Bila `emp` dikirim, KODE itulah yang menentukan untuk siapa pengajuan dibuat (employee_id diabaikan), sehingga
    // pengaju biasa yang mengisi kode karyawan lain ditolak 403 oleh targetEmployee(), bukan diam-diam disimpan atas nama dirinya.
    protected function employeeIdFromCode(?string $code, ?int $employeeId): ?int
    {
        if (! $code) {
            return $employeeId;
        }
        $id = Employee::where('code', $code)->value('id');
        abort_unless($id, 422, 'Karyawan tidak ditemukan.');

        return (int) $id;
    }
}
