<?php

namespace Database\Seeders;

use App\Models\Employee;
use App\Models\Holiday;
use App\Models\LeaveRequest;
use App\Models\LeaveType;
use Illuminate\Database\Seeder;

/** Data simulasi cuti dari app.js. Hanya untuk lokal. */
class LeaveSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local')) {
            return;
        }

        $data = json_decode(file_get_contents(__DIR__.'/data/leave_demo.json'), true);

        foreach ($data['holidays'] as $h) {
            Holiday::updateOrCreate(['date' => $h['date']], ['name' => $h['name'], 'type' => $h['type'], 'status' => $h['status']]);
        }

        foreach ($data['leaves'] as $l) {
            $employee = Employee::where('code', $l['emp'])->firstOrFail();
            $typeName = $l['type'] === 'Sakit' ? 'Cuti Sakit' : $l['type'];
            LeaveRequest::updateOrCreate(['number' => $l['no']], [
                'employee_id' => $employee->id,
                'leave_type_id' => LeaveType::where('name', $typeName)->firstOrFail()->id,
                'start_date' => $l['start'], 'end_date' => $l['end'], 'days' => $l['days'], 'reason' => $l['reason'],
                'status' => $l['status'], 'current_level' => $employee->manager_id ? 1 : 2,
            ]);
        }
    }
}
