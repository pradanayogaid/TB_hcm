<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('timesheets', function (Blueprint $t) {
            $t->id();
            $t->string('number', 20)->unique();                    // TS-2026-001
            $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $t->date('work_date');
            $t->string('type', 20)->default('Proyek');             // Harian, Proyek, Produksi
            $t->string('project', 100)->nullable();                // referensi proyek (milik domain PROJECT), teks dulu
            $t->string('activity', 500);
            $t->decimal('hours', 4, 1);
            $t->string('status', 20)->default('Menunggu');         // Menunggu, Disetujui, Ditolak, Dibatalkan
            $t->unsignedTinyInteger('current_level')->default(1);  // cermin langkah approval_steps
            $t->string('decision_note', 300)->nullable();
            $t->timestamps();
            $t->index(['employee_id', 'work_date']);
        });

        Schema::create('overtimes', function (Blueprint $t) {
            $t->id();
            $t->string('number', 20)->unique();                    // OT-2026-001
            $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $t->date('work_date');
            $t->decimal('hours', 3, 1);
            $t->string('reason', 500);
            $t->string('status', 20)->default('Menunggu');
            $t->unsignedTinyInteger('current_level')->default(1);
            $t->string('decision_note', 300)->nullable();
            $t->timestamps();
            $t->index(['employee_id', 'work_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('overtimes');
        Schema::dropIfExists('timesheets');
    }
};
