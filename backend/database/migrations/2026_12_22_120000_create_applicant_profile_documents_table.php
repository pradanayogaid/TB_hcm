<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('applicant_profile_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('applicant_account_id')->constrained('applicant_accounts')->cascadeOnDelete();
            $table->string('type', 50);
            $table->string('original_name', 255);
            $table->string('path', 255);
            $table->string('mime', 100);
            $table->unsignedInteger('size');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('applicant_profile_documents');
    }
};
