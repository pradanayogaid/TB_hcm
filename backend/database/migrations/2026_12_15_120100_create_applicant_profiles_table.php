<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('applicant_profiles', function (Blueprint $table) {
            $table->id();

            $table->foreignId('applicant_account_id')
                ->unique()
                ->constrained('applicant_accounts')
                ->cascadeOnDelete();

            $table->string('phone', 50)->nullable();
            $table->date('dob')->nullable();
            $table->string('city')->nullable();
            $table->string('edu', 50)->nullable();
            $table->string('school')->nullable();
            $table->string('major')->nullable();
            $table->string('cert')->nullable();
            $table->longText('exp')->nullable();

            // Simpan path privat, bukan URL publik.
            $table->string('cv_path')->nullable();
            $table->string('cv_original_name')->nullable();
            $table->string('cv_mime_type', 100)->nullable();
            $table->unsignedInteger('cv_size')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('applicant_profiles');
    }
};
