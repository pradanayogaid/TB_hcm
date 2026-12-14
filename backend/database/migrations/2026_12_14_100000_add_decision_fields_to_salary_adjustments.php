<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('salary_adjustments', function (Blueprint $t) {
            $t->string('decision_note', 300)->nullable();
            $t->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('salary_adjustments', function (Blueprint $t) {
            $t->dropConstrainedForeignId('created_by');
            $t->dropColumn('decision_note');
        });
    }
};
