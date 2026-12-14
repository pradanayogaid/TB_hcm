<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payroll_allocations', function (Blueprint $t) {
            $t->id();
            $t->foreignId('payroll_batch_id')->constrained()->cascadeOnDelete();
            $t->foreignId('payroll_item_id')->constrained()->restrictOnDelete();
            $t->foreignId('employee_id')->constrained()->restrictOnDelete();
            $t->foreignId('project_id')->nullable()->constrained()->nullOnDelete();
            $t->string('project_code', 20);
            $t->decimal('hours', 7, 1)->default(0);
            $t->unsignedBigInteger('amount');
            $t->timestamps();

            $t->index(['payroll_batch_id', 'project_code']);
            $t->index(['employee_id', 'project_code']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payroll_allocations');
    }
};
