<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('recruitment_vacancies', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('slug')->unique();
            $table->string('title');
            $table->string('dept');
            $table->string('type', 40);
            $table->string('location');
            $table->date('opened_at');
            $table->date('closing_at');
            $table->unsignedInteger('applicants')->default(0);
            $table->string('status', 20)->default('Draft');

            // Konten CMS untuk Portal Karier.
            $table->string('summary', 500)->nullable();
            $table->longText('description')->nullable();
            $table->longText('requirements')->nullable();
            $table->longText('benefits')->nullable();
            $table->string('meta_title')->nullable();
            $table->string('meta_description', 500)->nullable();
            $table->string('visibility', 20)->default('Draft');
            $table->timestamp('published_at')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->timestamps();

            $table->index(['visibility', 'status']);
            $table->index('closing_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('recruitment_vacancies');
    }
};
