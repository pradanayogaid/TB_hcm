<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\EmployeeProfile;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PayrollSettingController extends Controller
{
    private const PERCENT_KEYS = [
        'jht_employer', 'jht_employee', 'jp_employer', 'jp_employee', 'jkk_rate', 'jkm_rate',
    ];

    public function index()
    {
        return [
            'settings' => $this->settings(),
            'members' => Employee::with(['position:id,title', 'profile:id,employee_id,bpjs_tk_member'])
                ->where('status', 'Aktif')
                ->orderBy('code')
                ->get()
                ->map(fn (Employee $e) => [
                    'id' => $e->id,
                    'code' => $e->code,
                    'name' => $e->name,
                    'position' => optional($e->position)->title,
                    'employment_type' => $e->employment_type,
                    'eligible' => $e->employment_type === 'Tetap',
                    'bpjs_tk_member' => (bool) optional($e->profile)->bpjs_tk_member,
                ])
                ->values(),
        ];
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'settings' => ['required', 'array'],
            'settings.*' => ['nullable', 'numeric', 'min:0', 'max:99999999999'],
        ]);

        $known = DB::table('payroll_settings')->pluck('key')->all();

        foreach ($data['settings'] as $key => $value) {
            if (! in_array($key, $known, true)) {
                throw ValidationException::withMessages(['settings' => 'Pengaturan tidak dikenal: '.$key]);
            }
            if (in_array($key, self::PERCENT_KEYS, true) && $value !== null && (float) $value > 100) {
                throw ValidationException::withMessages(['settings' => 'Persentase tidak boleh lebih dari 100: '.$key]);
            }
        }

        DB::transaction(function () use ($data) {
            foreach ($data['settings'] as $key => $value) {
                DB::table('payroll_settings')->where('key', $key)->update([
                    'value' => $value,
                    'updated_at' => now(),
                ]);
            }
        });

        return ['settings' => $this->settings()];
    }

    public function setMember(Request $request, Employee $employee)
    {
        $data = $request->validate(['bpjs_tk_member' => ['required', 'boolean']]);

        if ($data['bpjs_tk_member'] && $employee->employment_type !== 'Tetap') {
            throw ValidationException::withMessages([
                'bpjs_tk_member' => 'Hanya karyawan Tetap yang dapat menjadi peserta BPJS Ketenagakerjaan.',
            ]);
        }

        $profile = $employee->profile ?: new EmployeeProfile(['employee_id' => $employee->id]);
        $profile->bpjs_tk_member = (bool) $data['bpjs_tk_member'];
        $profile->save();

        return ['id' => $employee->id, 'bpjs_tk_member' => (bool) $profile->bpjs_tk_member];
    }

    private function settings()
    {
        return DB::table('payroll_settings')->orderBy('id')->get(['key', 'label', 'value']);
    }
}
