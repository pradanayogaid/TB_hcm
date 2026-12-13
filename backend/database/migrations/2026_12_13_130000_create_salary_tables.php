<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('salary_components', function (Blueprint $t) {
            $t->id();
            $t->string('name', 100)->unique();
            $t->string('type', 20);                      // Earning / Deduction
            $t->string('calc', 20);                      // Gaji Pokok, Tetap, Persen, Manual
            $t->decimal('value', 12, 2)->default(0);     // Tetap = rupiah, Persen = persen dari gaji pokok
            $t->string('taxable', 10)->default('—');     // Ya / Tidak / —
            $t->string('status', 20)->default('Aktif');
            $t->unsignedSmallInteger('sort_order')->default(0);
            $t->timestamps();
        });

        Schema::create('payroll_periods', function (Blueprint $t) {
            $t->id();
            $t->string('name', 30)->unique();            // Desember 2026
            $t->unsignedSmallInteger('year');
            $t->unsignedTinyInteger('month');
            $t->date('pay_date');
            $t->string('status', 20)->default('Draft');  // Draft, Dihitung, Dibayar
            $t->timestamp('calculated_at')->nullable();
            $t->timestamps();
            $t->unique(['year', 'month']);
        });

        Schema::create('payroll_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('payroll_period_id')->constrained()->cascadeOnDelete();
            $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $t->unsignedBigInteger('base');
            $t->unsignedBigInteger('gross');
            $t->unsignedBigInteger('deduction');
            $t->unsignedBigInteger('net');
            $t->decimal('overtime_hours', 6, 1)->default(0);   // info saja, bukan tarif lembur
            $t->string('payment_status', 20)->default('Belum Dibayar');
            $t->timestamps();
            $t->unique(['payroll_period_id', 'employee_id']);
        });

        Schema::create('payroll_item_lines', function (Blueprint $t) {
            $t->id();
            $t->foreignId('payroll_item_id')->constrained()->cascadeOnDelete();
            $t->string('name', 100);
            $t->string('type', 20);                      // Earning / Deduction
            $t->unsignedBigInteger('amount');
            $t->string('source', 20);                    // Komponen / Penyesuaian
        });

        Schema::create('salary_adjustments', function (Blueprint $t) {
            $t->id();
            $t->string('code', 20)->unique();            // ADJ-2026-001
            $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $t->foreignId('payroll_period_id')->constrained()->cascadeOnDelete();
            $t->string('component', 100);
            $t->bigInteger('amount');                    // negatif = potongan
            $t->string('reason', 300);
            $t->string('status', 20)->default('Menunggu');
            $t->unsignedTinyInteger('current_level')->default(1);
            $t->timestamps();
        });

        Schema::create('salary_payments', function (Blueprint $t) {
            $t->id();
            $t->foreignId('payroll_item_id')->unique()->constrained()->cascadeOnDelete();
            $t->unsignedBigInteger('amount');
            $t->date('paid_on');
            $t->string('method', 30);
            $t->string('reference', 100)->nullable();
            $t->string('proof_note', 200)->nullable();   // bukti transfer (opsional), catatan teks dulu
            $t->foreignId('confirmed_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
        });

        // komponen bawaan; nilai bisa diubah di menu Komponen Gaji
        foreach ([
            ['Gaji Pokok', 'Earning', 'Gaji Pokok', 0, 'Ya'],
            ['Tunjangan Jabatan', 'Earning', 'Persen', 5, 'Ya'],
            ['Tunjangan Transport', 'Earning', 'Tetap', 600000, 'Tidak'],
            ['Tunjangan Makan', 'Earning', 'Tetap', 400000, 'Tidak'],
            ['BPJS Kesehatan', 'Deduction', 'Persen', 1, '—'],
            ['BPJS Ketenagakerjaan', 'Deduction', 'Persen', 2, '—'],
            ['PPh 21', 'Deduction', 'Manual', 0, '—'],
            ['Potongan Absensi', 'Deduction', 'Manual', 0, '—'],
        ] as $i => [$name, $type, $calc, $value, $taxable]) {
            DB::table('salary_components')->insert([
                'name' => $name, 'type' => $type, 'calc' => $calc, 'value' => $value, 'taxable' => $taxable,
                'sort_order' => $i + 1, 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        foreach (['salary_payments', 'salary_adjustments', 'payroll_item_lines', 'payroll_items', 'payroll_periods', 'salary_components'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
