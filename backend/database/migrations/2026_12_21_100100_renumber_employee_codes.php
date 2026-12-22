<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// Samakan ID karyawan lama (EMP-xxx) ke NO INDUK: tahun gabung + bulan gabung + nomor urut.
return new class extends Migration
{
    public function up(): void
    {
        $employees = DB::table('employees')->orderBy('join_date')->orderBy('id')->get(['id', 'join_date', 'created_at']);

        $sequence = [];
        $codes = [];
        foreach ($employees as $employee) {
            $date = substr((string) ($employee->join_date ?: $employee->created_at), 0, 7);
            $prefix = str_replace('-', '', $date);
            $sequence[$prefix] = ($sequence[$prefix] ?? 0) + 1;
            $codes[$employee->id] = $prefix.sprintf('%03d', $sequence[$prefix]);
        }

        // Dua fase supaya tidak bentrok dengan unique constraint.
        foreach ($codes as $id => $code) {
            DB::table('employees')->where('id', $id)->update(['code' => 'TMP'.$id]);
        }
        foreach ($codes as $id => $code) {
            DB::table('employees')->where('id', $id)->update(['code' => $code]);
        }
    }

    public function down(): void
    {
        // Tidak dikembalikan: nomor induk baru tetap dipakai.
    }
};
