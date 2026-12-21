<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('employee_profiles', function (Blueprint $t) {
            $t->id();
            $t->foreignId('employee_id')->unique()->constrained()->cascadeOnDelete();
            $t->string('company', 20)->nullable();                 // TB / KKB / TYP / KG
            $t->string('employment_status_raw', 50)->nullable();   // teks status kerja asli di Excel
            $t->text('nik')->nullable();                           // terenkripsi
            $t->string('birth_place')->nullable();
            $t->text('address')->nullable();                       // terenkripsi
            $t->string('ptkp', 10)->nullable();
            $t->string('bank_name', 50)->nullable();
            $t->string('education', 30)->nullable();
            $t->string('major')->nullable();
            $t->string('blood_type', 10)->nullable();
            $t->string('disc_type', 40)->nullable();
            $t->text('disc_note')->nullable();
            $t->string('coretax', 20)->nullable();
            $t->unsignedSmallInteger('source_row')->nullable();   // nomor baris di DATA_KARYAWAN.xlsx
            $t->boolean('needs_review')->default(false);
            $t->text('review_notes')->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('employee_profiles');
    }
};
