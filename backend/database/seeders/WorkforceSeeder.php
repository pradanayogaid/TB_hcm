<?php

namespace Database\Seeders;

use App\Models\Assignment;
use App\Models\Certificate;
use App\Models\Employee;
use App\Models\EmployeeSkill;
use App\Models\ManpowerRequest;
use App\Models\Project;
use App\Models\Skill;
use App\Models\Training;
use Illuminate\Database\Seeder;

/** Data contoh HCM (penugasan, kompetensi, sertifikat, pelatihan). Hanya untuk lingkungan lokal; aman dijalankan ulang. */
class WorkforceSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local')) {
            $this->command?->warn('Dilewati: bukan environment local.');

            return;
        }
        $emp = fn (string $code) => Employee::where('code', $code)->value('id');
        $prj = fn (string $code) => Project::where('code', $code)->value('id');

        $n = 0;
        foreach ([['EMP-001', 'PRJ-2026-001'], ['EMP-004', 'PRJ-2026-001'], ['EMP-008', 'PRJ-2026-004'],
            ['EMP-006', 'PRJ-2026-005'], ['EMP-013', 'PRJ-2026-005'], ['EMP-010', 'PRJ-2026-005']] as [$e, $p]) {
            $n++;
            if ($emp($e) && $prj($p)) {
                Assignment::firstOrCreate(['number' => 'ASG-'.str_pad($n, 3, '0', STR_PAD_LEFT)], [
                    'employee_id' => $emp($e), 'project_id' => $prj($p), 'role' => 'Personel proyek',
                    'start_date' => '2026-12-01', 'end_date' => '2026-12-18', 'status' => 'Aktif',
                ]);
            }
        }

        ManpowerRequest::firstOrCreate(['number' => 'MPR-001'], [
            'project_id' => $prj('PRJ-2026-004'), 'role' => 'Teknisi pengujian panel', 'count' => 2,
            'start_date' => '2026-12-21', 'end_date' => '2026-12-24', 'skill' => 'Cubicle Testing', 'status' => 'Menunggu',
        ]);

        $names = ['Panel Assembly', 'Transformer Maintenance', 'Cubicle Testing', 'Electrical Troubleshooting', 'Electrical Safety'];
        foreach ([['EMP-001', 1, 4], ['EMP-001', 4, 3], ['EMP-006', 0, 4], ['EMP-006', 3, 3], ['EMP-008', 2, 4], ['EMP-008', 3, 4], ['EMP-013', 4, 4]] as [$e, $i, $level]) {
            $skillId = Skill::where('name', $names[$i])->value('id');
            if ($emp($e) && $skillId) {
                EmployeeSkill::firstOrCreate(['employee_id' => $emp($e), 'skill_id' => $skillId], ['level' => $level, 'verification_note' => 'Review demo']);
            }
        }

        foreach ([
            ['EMP-001', 'Kompetensi pemeliharaan transformator (demo)', 'DEMO-001', '2024-12-01', '2027-12-01'],
            ['EMP-006', 'Keselamatan kelistrikan (demo)', 'DEMO-002', '2024-12-20', '2026-12-20'],
            ['EMP-008', 'Pengujian panel (demo)', 'DEMO-003', '2023-12-01', '2026-12-01'],
        ] as [$e, $name, $number, $issued, $expiry]) {
            if ($emp($e)) {
                Certificate::firstOrCreate(['number' => $number, 'issuer' => 'Lembaga simulasi'],
                    ['employee_id' => $emp($e), 'name' => $name, 'issued_date' => $issued, 'expiry_date' => $expiry]);
            }
        }

        if ($emp('EMP-006')) {
            Training::firstOrCreate(['employee_id' => $emp('EMP-006'), 'name' => 'Workshop Assembly Panel'],
                ['training_date' => '2026-11-18', 'provider' => 'Internal (demo)', 'hours' => 8]);
        }
    }
}
