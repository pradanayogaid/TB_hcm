<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('leave_types', function (Blueprint $t) {
            $t->id();
            $t->string('name', 100)->unique();
            $t->unsignedSmallInteger('max_days')->nullable();      // batas hari per pengajuan, null = bebas
            $t->string('duration_note', 100)->nullable();          // teks tampilan, mis. "12 hari / tahun"
            $t->boolean('paid')->default(true);
            $t->string('doc_requirement', 100)->nullable();
            $t->boolean('deducts_balance')->default(false);        // memotong saldo cuti tahunan
            $t->boolean('calendar_days')->default(false);          // hitung hari kalender (bukan hari kerja)
            $t->string('status', 20)->default('Aktif');
            $t->timestamps();
        });

        Schema::create('holidays', function (Blueprint $t) {
            $t->id();
            $t->date('date')->unique();
            $t->string('name', 150);
            $t->string('type', 30);                                // Libur Nasional, Cuti Bersama, Khusus
            $t->string('status', 20)->default('Aktif');            // Aktif, Draft
            $t->timestamps();
        });

        Schema::create('leave_balances', function (Blueprint $t) {
            $t->id();
            $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $t->unsignedSmallInteger('year');
            $t->unsignedSmallInteger('quota');
            $t->timestamps();
            $t->unique(['employee_id', 'year']);
        });

        Schema::create('leave_requests', function (Blueprint $t) {
            $t->id();
            $t->string('number', 20)->unique();                    // LV-2026-001
            $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $t->foreignId('leave_type_id')->constrained()->restrictOnDelete();
            $t->date('start_date');
            $t->date('end_date');
            $t->unsignedSmallInteger('days');
            $t->string('reason', 500);
            $t->string('status', 20)->default('Menunggu');         // Menunggu, Disetujui, Ditolak, Dibatalkan
            $t->unsignedTinyInteger('current_level')->default(1);  // 1 = atasan, 2 = HRD
            $t->foreignId('l1_by')->nullable()->constrained('users');
            $t->timestamp('l1_at')->nullable();
            $t->foreignId('l2_by')->nullable()->constrained('users');
            $t->timestamp('l2_at')->nullable();
            $t->string('decision_note', 300)->nullable();
            $t->timestamps();
            $t->index(['employee_id', 'start_date']);
        });

        DB::table('leave_types')->insert([
            ['name' => 'Cuti Tahunan', 'max_days' => null, 'duration_note' => '12 hari / tahun', 'paid' => true, 'doc_requirement' => 'Tidak wajib', 'deducts_balance' => true, 'calendar_days' => false],
            ['name' => 'Cuti Sakit', 'max_days' => null, 'duration_note' => 'Sesuai surat dokter', 'paid' => true, 'doc_requirement' => 'Surat dokter', 'deducts_balance' => false, 'calendar_days' => false],
            ['name' => 'Izin', 'max_days' => 2, 'duration_note' => 'Maks. 2 hari', 'paid' => true, 'doc_requirement' => 'Opsional', 'deducts_balance' => false, 'calendar_days' => false],
            ['name' => 'Cuti Melahirkan', 'max_days' => 90, 'duration_note' => '90 hari', 'paid' => true, 'doc_requirement' => 'Surat dokter', 'deducts_balance' => false, 'calendar_days' => true],
            ['name' => 'Cuti Menikah', 'max_days' => 3, 'duration_note' => '3 hari', 'paid' => true, 'doc_requirement' => 'Buku nikah', 'deducts_balance' => false, 'calendar_days' => false],
            ['name' => 'Cuti Khusus', 'max_days' => 3, 'duration_note' => '3 hari', 'paid' => true, 'doc_requirement' => 'Bukti pendukung', 'deducts_balance' => false, 'calendar_days' => false],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('leave_requests');
        Schema::dropIfExists('leave_balances');
        Schema::dropIfExists('holidays');
        Schema::dropIfExists('leave_types');
    }
};
