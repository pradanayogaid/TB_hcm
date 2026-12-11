<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('employees', function (Blueprint $t) {
            $t->id();
            $t->string('code', 20)->unique();
            $t->foreignId('user_id')->nullable()->unique()->constrained()->nullOnDelete();
            $t->foreignId('position_id')->constrained()->restrictOnDelete();
            $t->foreignId('manager_id')->nullable()->constrained('employees')->nullOnDelete();
            $t->string('name');
            $t->string('email')->unique();
            $t->string('phone', 30)->nullable();
            $t->string('gender', 20)->nullable();
            $t->date('birth_date')->nullable();
            $t->date('join_date');
            $t->string('employment_type', 20);
            $t->date('contract_end')->nullable();
            $t->string('work_location')->nullable();
            $t->string('status', 20)->default('Aktif');
            $t->unsignedBigInteger('base_salary')->default(0);
            // data sensitif, disimpan terenkripsi
            $t->text('npwp')->nullable();
            $t->text('bpjs_number')->nullable();
            $t->text('bank_account')->nullable();
            $t->timestamps();
        });
        Schema::table('departments', function (Blueprint $t) {
            $t->foreignId('head_id')->nullable()->constrained('employees')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('departments', fn (Blueprint $t) => $t->dropConstrainedForeignId('head_id'));
        Schema::dropIfExists('employees');
    }
};
