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
            'tax_brackets' => DB::table('payroll_tax_brackets')->orderBy('sort_order')->get(['id', 'lower_amount', 'upper_amount', 'rate', 'sort_order']),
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
            'tax_brackets' => ['sometimes', 'required', 'array', 'min:1', 'max:20'],
            'tax_brackets.*.lower_amount' => ['required_with:tax_brackets', 'numeric', 'min:0', 'max:999999999999'],
            'tax_brackets.*.upper_amount' => ['nullable', 'numeric', 'gt:tax_brackets.*.lower_amount', 'max:999999999999'],
            'tax_brackets.*.rate' => ['required_with:tax_brackets', 'numeric', 'min:0', 'max:100'],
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

        $overtimeKeys = [
            'overtime_point_2000', 'overtime_point_2030', 'overtime_point_2100',
            'overtime_point_2130', 'overtime_point_2200', 'overtime_point_2230',
            'overtime_point_2300', 'overtime_point_2330',
        ];
        if (array_intersect($overtimeKeys, array_keys($data['settings']))) {
            $points = DB::table('payroll_settings')->whereIn('key', $overtimeKeys)->pluck('value', 'key')->all();
            $points = array_merge($points, $data['settings']);
            $previous = 0;
            foreach ($overtimeKeys as $key) {
                $point = $points[$key] ?? null;
                if ($point === null || (float) $point <= $previous || (float) $point > 100) {
                    throw ValidationException::withMessages([
                        'settings' => 'Poin lembur harus positif dan meningkat pada setiap rentang waktu.',
                    ]);
                }
                $previous = (float) $point;
            }
        }

        $kkbKeys = array_map(
            fn (string $time): string => 'overtime_kkb_point_'.$time,
            ['1700', '1730', '1800', '1830', '1900', '1930', '2000', '2030', '2100', '2130', '2200', '2230', '2300', '2330', '2400']
        );
        if (array_intersect($kkbKeys, array_keys($data['settings']))) {
            $points = DB::table('payroll_settings')->whereIn('key', $kkbKeys)->pluck('value', 'key')->all();
            $points = array_merge($points, $data['settings']);
            foreach ($kkbKeys as $key) {
                if (! isset($points[$key]) || (float) $points[$key] < 0 || (float) $points[$key] > 100) {
                    throw ValidationException::withMessages(['settings' => 'Poin lembur KKB harus bernilai 0 sampai 100.']);
                }
            }
        }

        if (array_key_exists('tax_brackets', $data)) {
            $previousUpper = 0;
            foreach ($data['tax_brackets'] as $index => $bracket) {
                if ((float) $bracket['lower_amount'] !== (float) $previousUpper) {
                    throw ValidationException::withMessages([
                        "tax_brackets.{$index}.lower_amount" => 'Setiap lapisan harus dimulai dari batas atas lapisan sebelumnya.',
                    ]);
                }
                if ($bracket['upper_amount'] === null && $index !== array_key_last($data['tax_brackets'])) {
                    throw ValidationException::withMessages([
                        "tax_brackets.{$index}.upper_amount" => 'Lapisan tanpa batas atas harus menjadi lapisan terakhir.',
                    ]);
                }
                $previousUpper = $bracket['upper_amount'];
            }
        }

        DB::transaction(function () use ($data) {
            foreach ($data['settings'] as $key => $value) {
                DB::table('payroll_settings')->where('key', $key)->update([
                    'value' => $value,
                    'updated_at' => now(),
                ]);
            }

            if (array_key_exists('tax_brackets', $data)) {
                DB::table('payroll_tax_brackets')->delete();
                foreach ($data['tax_brackets'] as $index => $bracket) {
                    DB::table('payroll_tax_brackets')->insert([
                        'lower_amount' => $bracket['lower_amount'],
                        'upper_amount' => $bracket['upper_amount'] ?? null,
                        'rate' => $bracket['rate'],
                        'sort_order' => $index,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }
        });

        return [
            'settings' => $this->settings(),
            'tax_brackets' => DB::table('payroll_tax_brackets')->orderBy('sort_order')->get(['id', 'lower_amount', 'upper_amount', 'rate', 'sort_order']),
        ];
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
