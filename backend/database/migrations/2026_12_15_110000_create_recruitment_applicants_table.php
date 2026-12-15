<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('recruitment_applicants', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->foreignId('vacancy_id')
                ->constrained('recruitment_vacancies')
                ->restrictOnDelete();
            $table->string('name');
            $table->string('email');
            $table->string('phone', 50)->nullable();
            $table->string('source', 100)->nullable();
            $table->unsignedTinyInteger('score')->default(0);
            $table->string('stage', 40)->default('Screening');
            $table->string('status', 20)->default('Proses');
            $table->timestamp('applied_at')->useCurrent();
            $table->string('tracking_token_hash', 64)->nullable()->unique();
            $table->timestamps();

            $table->index(['vacancy_id', 'stage']);
            $table->index(['status', 'applied_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('recruitment_applicants');
    }
};
