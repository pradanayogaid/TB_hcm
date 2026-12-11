<?php

namespace Database\Seeders;

use App\Models\{Department, Division, Employee, Position, User};
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\{DB, Hash};

/** Data simulasi dari app.js. Hanya untuk lokal. */
class HrisDemoSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local')) {
            return;
        }

        $data = json_decode(file_get_contents(__DIR__.'/data/demo.json'), true);

        DB::transaction(function () use ($data) {
            foreach ($data['departments'] as $d) {
                $division = Division::firstOrCreate(['name' => $d['division']]);
                Department::updateOrCreate(['name' => $d['name']], [
                    'division_id' => $division->id, 'location' => $d['location'],
                ]);
            }

            foreach ($data['positions'] as $p) {
                Position::updateOrCreate(
                    ['title' => $p['title'], 'department_id' => Department::where('name', $p['dept'])->firstOrFail()->id],
                    ['level' => $p['level']]
                );
            }

            foreach ($data['employees'] as $e) {
                $dept = Department::where('name', $e['dept'])->firstOrFail();
                Employee::updateOrCreate(['code' => $e['id']], [
                    'position_id' => Position::where('title', $e['position'])->where('department_id', $dept->id)->firstOrFail()->id,
                    'name' => $e['name'], 'email' => $e['email'], 'phone' => $e['phone'],
                    'gender' => $e['gender'], 'birth_date' => $e['birth'], 'join_date' => $e['join'],
                    'employment_type' => $e['type'], 'status' => $e['status'],
                    'contract_end' => preg_match('/^\d{4}-\d{2}-\d{2}$/', $e['contractEnd']) ? $e['contractEnd'] : null,
                    'work_location' => $e['location'], 'base_salary' => $e['base'],
                    'npwp' => $e['npwp'], 'bpjs_number' => $e['bpjs'], 'bank_account' => $e['bank'],
                ]);
            }

            // atasan dan kepala departemen diisi setelah semua karyawan ada
            foreach ($data['employees'] as $e) {
                Employee::where('code', $e['id'])->update([
                    'manager_id' => Employee::where('name', $e['manager'])->value('id'),
                ]);
            }
            foreach ($data['departments'] as $d) {
                Department::where('name', $d['name'])->update([
                    'head_id' => Employee::where('name', $d['head'])->value('id'),
                ]);
            }

            // akun login contoh, password: password
            $accounts = ['EMP-003' => 'hrd', 'EMP-002' => 'finance', 'EMP-004' => 'karyawan', 'EMP-001' => 'karyawan'];
            foreach ($accounts as $code => $role) {
                $employee = Employee::where('code', $code)->firstOrFail();
                $user = User::firstOrNew(['email' => $employee->email]);
                $user->name = $employee->name;
                $user->password = Hash::make('password');
                $user->role = $role;
                $user->save();
                $employee->update(['user_id' => $user->id]);
            }
        });
    }
}
