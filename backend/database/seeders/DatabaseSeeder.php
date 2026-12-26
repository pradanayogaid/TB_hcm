<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            HrisDemoSeeder::class,
            HrAdminSeeder::class,
            LeaveSeeder::class,
            WorkforceSeeder::class,
            SalaryComponentEmployeeSeeder::class,
            PayrollSeeder::class,
        ]);
    }
}
