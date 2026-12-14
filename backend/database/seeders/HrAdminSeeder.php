<?php

namespace Database\Seeders;

use App\Models\Announcement;
use App\Models\CompanyPolicy;
use App\Models\DisciplineRecord;
use App\Models\Employee;
use App\Models\EmployeeWarning;
use App\Models\User;
use Illuminate\Database\Seeder;

/** Data simulasi HR Administration dari app.js. Hanya untuk lokal. */
class HrAdminSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local')) {
            return;
        }

        $data = json_decode(file_get_contents(__DIR__.'/data/hr_demo.json'), true);
        $hr = User::where('role', 'hrd')->value('id');

        foreach (array_reverse($data['announcements']) as $i => $a) {
            Announcement::firstOrCreate(['number' => 'ANN-2026-'.str_pad($i + 1, 3, '0', STR_PAD_LEFT)], [
                'title' => $a['title'], 'category' => $a['category'], 'content' => $a['content'], 'status' => $a['status'],
                'published_at' => $a['status'] === 'Publikasi' ? $a['date'].' 08:00:00' : null, 'author_id' => $hr,
            ]);
        }

        foreach ($data['policies'] as $p) {
            CompanyPolicy::firstOrCreate(['name' => $p['name']], [
                'category' => $p['category'], 'owner' => $p['owner'], 'status' => $p['status'], 'updated_by' => $hr,
            ]);
        }

        foreach (array_reverse($data['warnings']) as $w) {
            $employee = Employee::where('code', $w['emp'])->firstOrFail();
            $warning = EmployeeWarning::firstOrCreate(['number' => $w['no']], [
                'employee_id' => $employee->id, 'type' => $w['type'], 'issued_on' => $w['date'], 'valid_until' => $w['valid'],
                'reason' => $w['reason'], 'issued_by' => $hr,
            ]);

            // catatan disiplin yang sama (tanggal, tindakan) ditautkan ke surat peringatannya
            foreach ($data['discipline'] as $d) {
                if ($d['emp'] === $w['emp'] && $d['date'] === $w['date'] && $d['action'] === $w['type']) {
                    DisciplineRecord::firstOrCreate(['employee_id' => $employee->id, 'occurred_on' => $d['date'], 'action' => $d['action']], [
                        'warning_id' => $warning->id, 'event' => $d['event'], 'category' => $d['category'], 'created_by' => $hr,
                    ]);
                }
            }
        }

        // catatan tanpa surat peringatan (mis. penghargaan)
        foreach ($data['discipline'] as $d) {
            $employee = Employee::where('code', $d['emp'])->firstOrFail();
            DisciplineRecord::firstOrCreate(['employee_id' => $employee->id, 'occurred_on' => $d['date'], 'action' => $d['action']], [
                'event' => $d['event'], 'category' => $d['category'], 'status' => $d['status'], 'created_by' => $hr,
            ]);
        }
    }
}
