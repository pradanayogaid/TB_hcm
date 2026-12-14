<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // referensi proyek (milik domain PROJECT; di HCM masih master lokal/mock)
        Schema::create('projects', function (Blueprint $t) {
            $t->id();
            $t->string('code', 20)->unique();                       // PRJ-2026-001, INT-2026
            $t->string('name', 150);
            $t->string('site', 100)->nullable();
            $t->string('kind', 20)->default('Proyek');              // Proyek, Produksi, Internal
            $t->foreignId('manager_id')->nullable()->constrained('employees')->nullOnDelete();
            $t->string('status', 20)->default('Aktif');            // Aktif, Selesai, Ditunda
            $t->timestamps();
        });

        Schema::create('manpower_requests', function (Blueprint $t) {
            $t->id();
            $t->string('number', 20)->unique();                     // MPR-001
            $t->foreignId('project_id')->constrained()->restrictOnDelete();
            $t->string('role', 150);
            $t->unsignedSmallInteger('count');
            $t->date('start_date');
            $t->date('end_date');
            $t->string('skill', 100)->nullable();                   // nama kompetensi yang dibutuhkan
            $t->string('status', 20)->default('Menunggu');         // Menunggu, Disetujui, Ditolak
            $t->string('decision_note', 300)->nullable();
            $t->foreignId('decided_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
        });

        Schema::create('assignments', function (Blueprint $t) {
            $t->id();
            $t->string('number', 20)->unique();                     // ASG-001
            $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $t->foreignId('project_id')->constrained()->restrictOnDelete();
            $t->string('role', 150);
            $t->date('start_date');
            $t->date('end_date');
            $t->string('status', 20)->default('Aktif');            // Aktif, Selesai
            $t->timestamps();
            $t->index(['employee_id', 'start_date']);
        });

        Schema::create('skills', function (Blueprint $t) {
            $t->id();
            $t->string('name', 100)->unique();
            $t->timestamps();
        });

        Schema::create('employee_skills', function (Blueprint $t) {
            $t->id();
            $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $t->foreignId('skill_id')->constrained()->cascadeOnDelete();
            $t->unsignedTinyInteger('level');                       // 1-4
            $t->string('verification_note', 300)->nullable();
            $t->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
            $t->unique(['employee_id', 'skill_id']);
        });

        Schema::create('certificates', function (Blueprint $t) {
            $t->id();
            $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $t->string('name', 200);
            $t->string('issuer', 150);
            $t->string('number', 100);
            $t->date('issued_date');
            $t->date('expiry_date')->nullable();
            $t->timestamps();
            $t->unique(['number', 'issuer']);
        });

        Schema::create('trainings', function (Blueprint $t) {
            $t->id();
            $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $t->string('name', 200);
            $t->date('training_date');
            $t->string('provider', 150);
            $t->decimal('hours', 4, 1);
            $t->timestamps();
        });

        // data referensi awal (sama dengan master HCM)
        $now = now();
        foreach (['Panel Assembly', 'Transformer Maintenance', 'Cubicle Testing', 'Electrical Troubleshooting', 'Electrical Safety'] as $name) {
            DB::table('skills')->insert(['name' => $name, 'created_at' => $now, 'updated_at' => $now]);
        }
        $projects = [
            ['PRJ-2026-001', 'Maintenance Transformator', 'Cikarang', 'Proyek', 'Budi Santoso'],
            ['PRJ-2026-004', 'Testing & Commissioning Cubicle', 'Cikarang', 'Proyek', 'Budi Santoso'],
            ['PRJ-2026-005', 'Produksi & Instalasi Panel Listrik', 'Site Surabaya', 'Produksi', 'Hendra Gunawan'],
            ['INT-2026', 'Internal / Overhead', 'Kantor Pusat', 'Internal', 'Rina Wijaya'],
        ];
        foreach ($projects as [$code, $name, $site, $kind, $manager]) {
            DB::table('projects')->insert([
                'code' => $code, 'name' => $name, 'site' => $site, 'kind' => $kind, 'status' => 'Aktif',
                'manager_id' => DB::table('employees')->where('name', $manager)->value('id'),   // null bila nama tidak ada
                'created_at' => $now, 'updated_at' => $now,
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('trainings');
        Schema::dropIfExists('certificates');
        Schema::dropIfExists('employee_skills');
        Schema::dropIfExists('skills');
        Schema::dropIfExists('assignments');
        Schema::dropIfExists('manpower_requests');
        Schema::dropIfExists('projects');
    }
};
