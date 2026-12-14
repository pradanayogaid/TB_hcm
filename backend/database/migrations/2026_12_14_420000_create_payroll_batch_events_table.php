<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payroll_batch_events', function (Blueprint $t) {
            $t->id();
            $t->foreignId('payroll_batch_id')->constrained()->cascadeOnDelete();
            $t->string('event', 60);
            $t->string('from_status', 30)->nullable();
            $t->string('to_status', 30)->nullable();
            $t->string('reference', 100)->nullable();
            $t->string('note', 300)->nullable();
            $t->foreignId('performed_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();

            $t->index(['payroll_batch_id', 'event']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payroll_batch_events');
    }
};
