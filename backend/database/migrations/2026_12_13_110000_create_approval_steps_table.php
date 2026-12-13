<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('approval_steps', function (Blueprint $t) {
            $t->id();
            $t->morphs('approvable');                              // cuti, lembur, timesheet, dst.
            $t->unsignedTinyInteger('level');                      // 1..3 sesuai approval_flows
            $t->string('label', 50);                               // Atasan Langsung, HRD, Finance, ...
            $t->string('status', 20)->default('Menunggu');         // Menunggu, Disetujui, Ditolak, Dilewati, Dibatalkan
            $t->foreignId('decided_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamp('decided_at')->nullable();
            $t->string('note', 300)->nullable();
            $t->timestamps();
            $t->unique(['approvable_type', 'approvable_id', 'level']);
        });

        // pengajuan cuti yang masih menunggu sebelum mesin ini ada: buatkan langkahnya
        $flow = DB::table('approval_flows')->where('type', 'Cuti & Izin')->first();
        $labels = $flow ? array_values(array_filter([$flow->level1, $flow->level2, $flow->level3])) : [];
        $labels = $labels ?: ['Atasan Langsung', 'HRD'];

        foreach (DB::table('leave_requests')->where('status', 'Menunggu')->get() as $r) {
            $manager = DB::table('employees')->where('id', $r->employee_id)->value('manager_id');
            foreach ($labels as $i => $label) {
                $status = ($label === 'Atasan Langsung' && ! $manager) ? 'Dilewati'
                    : (($i + 1) < $r->current_level ? 'Disetujui' : 'Menunggu');
                DB::table('approval_steps')->insert([
                    'approvable_type' => 'App\\Models\\LeaveRequest', 'approvable_id' => $r->id,
                    'level' => $i + 1, 'label' => $label, 'status' => $status,
                    'created_at' => now(), 'updated_at' => now(),
                ]);
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('approval_steps');
    }
};
