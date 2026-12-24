<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('offering_letters', function (Blueprint $table) {
            $table->id();
            $table->foreignId('applicant_id')->constrained('recruitment_applicants')->cascadeOnDelete();
            $table->string('number', 60)->unique();
            $table->date('letter_date');
            $table->string('position_title', 150);
            $table->date('join_date');
            $table->unsignedBigInteger('salary')->default(0);
            $table->string('allowance', 255)->nullable();
            $table->string('contract_type', 100)->nullable();
            $table->string('work_location', 150)->nullable();
            $table->string('work_time', 100)->nullable();
            $table->date('valid_until');
            $table->string('status', 20)->default('Draft');
            $table->text('rejection_reason')->nullable();
            $table->timestamp('responded_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['status', 'letter_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('offering_letters');
    }
};
