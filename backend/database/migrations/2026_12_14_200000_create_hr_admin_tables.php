<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('announcements', function (Blueprint $t) {
            $t->id();
            $t->string('number', 20)->unique();                 // ANN-2026-001
            $t->string('title', 150);
            $t->string('category', 30);
            $t->text('content');
            $t->string('status', 20)->default('Draft');         // Draft, Publikasi
            $t->timestamp('published_at')->nullable();
            $t->foreignId('author_id')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
        });

        Schema::create('company_policies', function (Blueprint $t) {
            $t->id();
            $t->string('name', 150)->unique();
            $t->string('category', 50);
            $t->string('owner', 50)->default('HRD');
            $t->text('content')->nullable();
            $t->unsignedSmallInteger('version')->default(1);    // naik otomatis jika isi berubah
            $t->string('status', 20)->default('Aktif');         // Aktif, Review, Nonaktif
            $t->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
        });

        Schema::create('employee_warnings', function (Blueprint $t) {
            $t->id();
            $t->string('number', 20)->unique();                 // SP-2026-001
            $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $t->string('type', 20);                             // Teguran Lisan, SP 1, SP 2, SP 3
            $t->date('issued_on');
            $t->date('valid_until');
            $t->string('reason', 500);
            $t->timestamp('revoked_at')->nullable();            // status Dicabut jika terisi
            $t->string('revoked_reason', 300)->nullable();
            $t->foreignId('revoked_by')->nullable()->constrained('users')->nullOnDelete();
            $t->foreignId('issued_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
            $t->index(['employee_id', 'issued_on']);
        });

        Schema::create('discipline_records', function (Blueprint $t) {
            $t->id();
            $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $t->foreignId('warning_id')->nullable()->constrained('employee_warnings')->nullOnDelete();
            $t->string('event', 200);
            $t->string('category', 30);                         // Kedisiplinan, Administrasi, Penghargaan
            $t->date('occurred_on');
            $t->string('action', 100);
            $t->string('status', 20)->default('Aktif');         // dicerminkan dari surat peringatan jika ada warning_id
            $t->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
            $t->index(['employee_id', 'occurred_on']);
        });
    }

    public function down(): void
    {
        foreach (['discipline_records', 'employee_warnings', 'company_policies', 'announcements'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
