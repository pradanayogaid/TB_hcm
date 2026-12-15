<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('recruitment_applicants', function (Blueprint $table) {
            $table->foreignId('applicant_account_id')
                ->nullable()
                ->after('id')
                ->constrained('applicant_accounts')
                ->nullOnDelete();

            $table->index('applicant_account_id');
        });
    }

    public function down(): void
    {
        Schema::table('recruitment_applicants', function (Blueprint $table) {
            $table->dropForeign(['applicant_account_id']);
            $table->dropIndex(['applicant_account_id']);
            $table->dropColumn('applicant_account_id');
        });
    }
};
