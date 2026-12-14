<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payroll_batches', function (Blueprint $t) {
            $t->id();
            $t->foreignId('payroll_period_id')->unique()->constrained()->restrictOnDelete();
            $t->string('number', 30)->unique();
            $t->string('status', 30)->default('Draft');
            $t->string('posting_status', 30)->default('Belum dikirim');
            $t->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamp('submitted_at')->nullable();
            $t->timestamp('approved_at')->nullable();
            $t->timestamp('posted_at')->nullable();
            $t->string('posting_reference', 100)->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payroll_batches');
    }
};
