<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('positions', function (Blueprint $t) {
            $t->text('job_summary')->nullable();
            $t->text('qualification')->nullable();
        });

        Schema::create('approval_flows', function (Blueprint $t) {
            $t->id();
            $t->string('type', 50)->unique();
            $t->string('level1', 50);
            $t->string('level2', 50)->nullable();
            $t->string('level3', 50)->nullable();
            $t->string('status', 20)->default('Aktif');
            $t->timestamps();
        });

        // alur bawaan, diisi di migration supaya semua anggota tim punya
        foreach ([
            ['Cuti & Izin', 'Atasan Langsung', 'HRD', null],
            ['Lembur', 'Atasan Langsung', 'HRD', 'Finance'],
            ['Timesheet', 'Project Manager', 'HRD', null],
            ['Penggajian', 'HRD', 'Finance', 'Manajemen'],
            ['Rekrutmen', 'HRD', 'User Departemen', 'Direktur'],
        ] as [$type, $l1, $l2, $l3]) {
            DB::table('approval_flows')->insert([
                'type' => $type, 'level1' => $l1, 'level2' => $l2, 'level3' => $l3,
                'created_at' => now(), 'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('approval_flows');
        Schema::table('positions', fn (Blueprint $t) => $t->dropColumn(['job_summary', 'qualification']));
    }
};
