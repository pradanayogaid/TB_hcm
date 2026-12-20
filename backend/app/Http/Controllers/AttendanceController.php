<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use App\Models\AttendancePayrollInput;
use App\Models\AttendanceCorrection;
use App\Models\Employee;
use App\Models\Holiday;
use App\Models\LeaveRequest;
use App\Models\Shift;
use App\Models\WorkLocation;
use App\Models\WorkLocationRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AttendanceController extends Controller
{
    private const TZ = 'Asia/Jakarta';

    public function index(Request $request)
    {
        $month = $request->validate(['month' => ['nullable', 'date_format:Y-m']])['month'] ?? now(self::TZ)->format('Y-m');
        $start = Carbon::parse($month.'-01');
        $user = $request->user();
        $me = Employee::where('user_id', $user->id)->first();
        // karyawan hanya melihat diri sendiri dan bawahan langsung
        $all = in_array($user->role, ['admin', 'hrd', 'manajemen'], true);
        $ids = $all ? null : Employee::where('id', $me?->id)->orWhere('manager_id', $me?->id ?? 0)->pluck('id');
        $scope = fn ($q) => $q->with('employee:id,code,name,manager_id')->when(! $all, fn ($q) => $q->whereIn('employee_id', $ids));

        return [
            'month' => $month,
            'today' => now(self::TZ)->toDateString(),
            'me' => $me?->id,
            'attendances' => $scope(Attendance::query())
                ->whereBetween('date', [$start->toDateString(), $start->copy()->endOfMonth()->toDateString()])
                ->orderByDesc('date')->get(),
            'daily_payroll_inputs' => AttendancePayrollInput::with('employee:id,code,name,manager_id')
                ->whereBetween('date', [
                    $start->copy()->subMonth()->day(26)->toDateString(),
                    $start->copy()->addDays(24)->toDateString(),
                ])
                ->when(! $all, fn ($q) => $q->whereIn('employee_id', $ids))
                ->orderBy('date')->get(),
            'corrections' => $scope(AttendanceCorrection::query())->latest('id')->limit(200)->get(),
            'shifts' => Shift::orderBy('id')->get(),
            'locations' => WorkLocation::orderBy('name')->get(),
            'location_requests' => WorkLocationRequest::with('employee:id,code,name,manager_id')
                ->when(! in_array($user->role, ['admin', 'hrd'], true),
                    fn ($q) => $q->where('employee_id', $me?->id ?? 0))
                ->latest('id')->limit(200)->get(),
        ];
    }

    public function savePayrollInput(Request $request)
    {
        $data = $request->validate([
            'employee_id' => ['required', 'integer', 'exists:employees,id'],
            'date' => ['required', 'date'],
            'spr' => ['required', 'integer', 'min:0'],
            'lp' => ['required', 'integer', 'min:0'],
        ]);

        $input = AttendancePayrollInput::updateOrCreate(
            [
                'employee_id' => $data['employee_id'],
                'date' => $data['date'],
            ],
            [
                'spr' => (int) $data['spr'],
                'lp' => (int) $data['lp'],
            ]
        );

        return [
            'message' => 'Input SPR dan LP berhasil disimpan.',
            'input' => $input->load('employee:id,code,name'),
        ];
    }

    public function annualReport(Request $request)
    {
        $year = (int) ($request->validate([
            'year' => ['required', 'integer', 'min:2000', 'max:2100'],
        ])['year']);

        $user = $request->user();
        $me = Employee::where('user_id', $user->id)->first();
        $all = in_array($user->role, ['admin', 'hrd', 'manajemen'], true);

        $employees = Employee::query()
            ->when(! $all, fn ($q) => $q->where(function ($q) use ($me) {
                $q->where('id', $me?->id ?? 0)
                    ->orWhere('manager_id', $me?->id ?? 0);
            }))
            ->orderBy('name')
            ->get(['id', 'code', 'name', 'join_date']);

        $start = Carbon::create($year, 1, 1, 0, 0, 0, self::TZ)->startOfDay();
        $end = Carbon::create($year, 12, 31, 0, 0, 0, self::TZ)->startOfDay();
        $cutoff = $year === (int) now(self::TZ)->format('Y')
            ? now(self::TZ)->startOfDay()
            : $end->copy();

        $employeeIds = $employees->pluck('id');

        $holidays = Holiday::where('status', 'Aktif')
            ->whereBetween('date', [$start->toDateString(), $end->toDateString()])
            ->pluck('date')
            ->map(fn ($date) => Carbon::parse($date, self::TZ)->toDateString())
            ->flip();

        $leaveDays = [];
        $leaves = LeaveRequest::with('type:id,calendar_days')
            ->whereIn('employee_id', $employeeIds)
            ->where('status', 'Disetujui')
            ->whereDate('start_date', '<=', $end->toDateString())
            ->whereDate('end_date', '>=', $start->toDateString())
            ->get();

        foreach ($leaves as $leave) {
            $date = Carbon::parse($leave->start_date, self::TZ)->max($start)->startOfDay();
            $last = Carbon::parse($leave->end_date, self::TZ)->min($end)->startOfDay();

            while ($date->lte($last)) {
                $key = $date->toDateString();

                if ($date->lte($cutoff) && $date->isWeekday() && ! $holidays->has($key)) {
                    $leaveDays[$leave->employee_id][$key] = true;
                }

                $date->addDay();
            }
        }

        $attendanceRows = Attendance::whereIn('employee_id', $employeeIds)
            ->whereBetween('date', [$start->toDateString(), $end->toDateString()])
            ->get(['employee_id', 'date', 'late_minutes', 'clock_in', 'clock_out']);

        $attendanceByEmployee = [];
        foreach ($attendanceRows as $row) {
            $attendanceByEmployee[$row->employee_id][Carbon::parse($row->date, self::TZ)->toDateString()] = $row;
        }

        $result = [];
        foreach ($employees as $employee) {
            $joinDate = Carbon::parse($employee->join_date, self::TZ)->startOfDay();
            $monthly = [];
            $totalPresent = 0;
            $totalExpected = 0;
            $totalLate = 0;
            $totalLateMinutes = 0;

            for ($month = 1; $month <= 12; $month++) {
                $monthStart = Carbon::create($year, $month, 1, 0, 0, 0, self::TZ)->startOfDay();
                $monthEnd = $monthStart->copy()->endOfMonth();
                $monthCutoff = $monthEnd->min($cutoff);
                $expected = 0;
                $present = 0;
                $late = 0;
                $lateMinutes = 0;

                if ($monthStart->lte($cutoff) && $monthEnd->gte($joinDate)) {
                    $date = $monthStart->max($joinDate)->startOfDay();

                    while ($date->lte($monthCutoff)) {
                        $key = $date->toDateString();

                        if ($date->isWeekday() && ! $holidays->has($key)) {
                            $attendance = $attendanceByEmployee[$employee->id][$key] ?? null;

                            if ($attendance) {
                                // Absensi tercatat tetap dihitung, termasuk Dinas Luar Kota,
                                // meskipun tanggal tersebut beririsan dengan cuti disetujui.
                                $expected++;
                                $present++;

                                if ((int) $attendance->late_minutes > 0) {
                                    $late++;
                                    $lateMinutes += (int) $attendance->late_minutes;
                                }
                            } elseif (empty($leaveDays[$employee->id][$key])) {
                                // Cuti disetujui tanpa absensi tidak masuk denominator.
                                $expected++;
                            }
                        }

                        $date->addDay();
                    }
                }

                $monthly[] = [
                    'month' => $month,
                    'expected' => $expected,
                    'present' => $present,
                    'percentage' => $expected ? round($present / $expected * 100, 2) : 0,
                    'late' => $late,
                    'late_minutes' => $lateMinutes,
                ];

                $totalExpected += $expected;
                $totalPresent += $present;
                $totalLate += $late;
                $totalLateMinutes += $lateMinutes;
            }

            $result[] = [
                'id' => $employee->id,
                'code' => $employee->code,
                'name' => $employee->name,
                'join_date' => $employee->join_date,
                'months' => $monthly,
                'total_expected' => $totalExpected,
                'total_present' => $totalPresent,
                'percentage' => $totalExpected ? round($totalPresent / $totalExpected * 100, 2) : 0,
                'late' => $totalLate,
                'late_minutes' => $totalLateMinutes,
            ];
        }

        return [
            'year' => $year,
            'as_of' => $cutoff->toDateString(),
            'employees' => $result,
        ];
    }

    public function clock(Request $request)
    {
        $employee = $this->me($request);
        $locationName = 'Lokal (GPS nonaktif)';
        $payrollLocation = null;

        // GPS dan validasi radius tetap diwajibkan di luar environment lokal.
        if (! app()->environment('local')) {
            $pos = $request->validate([
                'latitude' => ['required', 'numeric', 'between:-90,90'],
                'longitude' => ['required', 'numeric', 'between:-180,180'],
            ]);
            $location = WorkLocation::where('status', 'Aktif')->get()->first(
                fn ($l) => $this->distance($pos['latitude'], $pos['longitude'], $l->latitude, $l->longitude) <= $l->radius
            );
            abort_unless($location, 422, 'Anda berada di luar radius lokasi kerja.');
            $locationName = $location->name;
            $payrollLocation = $location->payroll_location;
        }

        $now = now(self::TZ);
        // absen masuk yang belum pulang (termasuk shift malam dari kemarin)
        $open = Attendance::where('employee_id', $employee->id)->whereNull('clock_out')
            ->where('date', '>=', $now->copy()->subDay()->toDateString())->latest('date')->first();
        $shift = Shift::find($employee->shift_id) ?? Shift::where('status', 'Aktif')->orderBy('id')->first();
        $overnight = $shift && $shift->end_time < $shift->start_time;

        if ($open && (substr($open->date, 0, 10) === $now->toDateString() || $overnight)) {
            $open->update(['clock_out' => $now->format('H:i')]);

            return ['message' => 'Absen pulang tercatat.'];
        }

        // Pada environment lokal, lokasi dipilih dari master lokasi aktif.
        if (app()->environment('local')) {
            $locationId = $request->validate([
                'location_id' => ['required', 'integer',
                    Rule::exists('work_locations', 'id')->where('status', 'Aktif')],
            ])['location_id'];

            $location = WorkLocation::where('status', 'Aktif')->findOrFail($locationId);
            $locationName = $location->name;
            $payrollLocation = $location->payroll_location;
        }

        abort_if(Attendance::where('employee_id', $employee->id)->where('date', $now->toDateString())->exists(), 422, 'Absensi hari ini sudah lengkap.');
        Attendance::create([
            'employee_id' => $employee->id, 'date' => $now->toDateString(), 'clock_in' => $now->format('H:i'),
            'late_minutes' => $this->late($shift, $now->format('H:i')),
            'location_name' => $locationName,
            'payroll_location' => $payrollLocation,
        ]);

        return ['message' => 'Absen masuk tercatat.'];
    }

    public function storeCorrection(Request $request)
    {

        $type = $request->input('type', 'Koreksi');
        $isDinas = $type === 'Dinas Luar Kota';

        $data = $request->validate([
            'type' => ['sometimes', Rule::in(['Koreksi', 'Dinas Luar Kota'])],
            'date' => [$isDinas ? 'required' : 'required', 'date',
                ...($isDinas ? [] : ['before_or_equal:'.now(self::TZ)->toDateString()])],
            'end_date' => [$isDinas ? 'required' : 'nullable', 'date', 'after_or_equal:date'],
            'clock_in' => ['required', 'date_format:H:i'],
            'clock_out' => [$isDinas ? 'required' : 'nullable', 'date_format:H:i'],
            'reason' => ['required', 'string', 'max:500'],
            'location_id' => [
                $isDinas ? 'required' : 'nullable',
                'integer',
                Rule::exists('work_locations', 'id')->where('status', 'Aktif'),
            ],
        ]);

        $employee = $this->me($request);

        if ($isDinas) {
            $this->assertDinasRangeAvailable($employee, $data['date'], $data['end_date']);
        }

        AttendanceCorrection::create([
            'employee_id' => $employee->id,
            'type' => $type,
            'date' => $data['date'],
            'end_date' => $isDinas ? $data['end_date'] : null,
            'clock_in' => $data['clock_in'],
            'clock_out' => $data['clock_out'] ?? null,
            'reason' => $data['reason'],
            'location_id' => $isDinas ? $data['location_id'] : null,
        ]);

        return response()->noContent(201);
    }
    public function decide(Request $request, AttendanceCorrection $correction)
    {

        $status = $request->validate([
            'status' => ['required', Rule::in(['Disetujui', 'Ditolak'])],
        ])['status'];

        $user = $request->user();
        $me = Employee::where('user_id', $user->id)->value('id');
        $employee = $correction->employee;

        abort_if($employee->id === $me, 403, 'Tidak bisa memutuskan pengajuan sendiri.');
        abort_unless(
            in_array($user->role, ['admin', 'hrd'], true) ||
            ($me && $employee->manager_id === $me),
            403,
            'Hanya atasan langsung atau HRD.'
        );
        abort_if($correction->status !== 'Menunggu', 422, 'Sudah diputuskan.');

        DB::transaction(function () use ($correction, $employee, $status, $user) {
            $correction->update(['status' => $status, 'decided_by' => $user->id]);

            if ($status !== 'Disetujui') {
                return;
            }

            $shift = Shift::find($employee->shift_id) ?? Shift::orderBy('id')->first();

            if (($correction->type ?? 'Koreksi') === 'Dinas Luar Kota') {
                $location = WorkLocation::where('id', $correction->location_id)
                    ->where('status', 'Aktif')
                    ->firstOrFail();

                $endDate = $correction->end_date ?: $correction->date;
                $this->assertDinasRangeAvailable(
                    $employee, $correction->date, $endDate, $correction->id
                );

                $date = Carbon::parse($correction->date);
                $lastDate = Carbon::parse($endDate);

                while ($date->lte($lastDate)) {
                    Attendance::create([
                        'employee_id' => $employee->id,
                        'date' => $date->toDateString(),
                        'clock_in' => $correction->clock_in,
                        'clock_out' => $correction->clock_out,
                        'late_minutes' => $this->late($shift, $correction->clock_in),
                        'location_name' => $location->name,
                        'payroll_location' => $location->payroll_location,
                    ]);
                    $date->addDay();
                }
                return;
            }

            Attendance::updateOrCreate(
                ['employee_id' => $employee->id, 'date' => substr($correction->date, 0, 10)],
                [
                    'clock_in' => $correction->clock_in,
                    'clock_out' => $correction->clock_out,
                    'late_minutes' => $this->late($shift, $correction->clock_in),
                ]
            );
        });

        return response()->noContent();
    }
    private function assertDinasRangeAvailable(Employee $employee, string $start, string $end, ?int $ignoreCorrectionId = null): void
    {
        $hasAttendance = Attendance::where('employee_id', $employee->id)
            ->whereBetween('date', [$start, $end])
            ->exists();
        abort_if($hasAttendance, 422, 'Rentang tanggal dinas berbenturan dengan absensi yang sudah tercatat.');

        $overlap = AttendanceCorrection::where('employee_id', $employee->id)
            ->where('status', 'Menunggu')
            ->when($ignoreCorrectionId, fn ($q) => $q->where('id', '!=', $ignoreCorrectionId))
            ->where(function ($q) use ($start, $end) {
                $q->whereBetween('date', [$start, $end])
                    ->orWhere(function ($q) use ($start, $end) {
                        $q->whereNotNull('end_date')
                            ->where('date', '<=', $end)
                            ->where('end_date', '>=', $start);
                    });
            })
            ->exists();
        abort_if($overlap, 422, 'Rentang tanggal dinas berbenturan dengan pengajuan koreksi atau dinas yang masih menunggu.');
    }

    public function saveShift(Request $request, ?Shift $shift = null)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i'],
            'tolerance' => ['required', 'integer', 'between:0,240'],
        ]);
        $shift ? $shift->update($data) : Shift::create($data);

        return response()->noContent();
    }

    public function storeLocationRequest(Request $request)
    {
        $employee = $this->me($request);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        WorkLocationRequest::create([
            ...$data,
            'employee_id' => $employee->id,
            'status' => 'Menunggu',
        ]);

        return response()->noContent(201);
    }

    public function decideLocationRequest(Request $request, WorkLocationRequest $locationRequest)
    {

        $user = $request->user();
        abort_unless($user->role === 'hrd', 403,
            'Hanya HRD yang dapat memutuskan pengajuan lokasi.');

        $data = $request->validate([
            'status' => ['required', Rule::in(['Disetujui', 'Ditolak'])],
            'payroll_location' => [
                $request->input('status') === 'Disetujui' ? 'required' : 'nullable',
                Rule::in(['WS', 'LK']),
            ],
        ]);

        abort_if($locationRequest->status !== 'Menunggu', 422, 'Pengajuan sudah diputuskan.');

        DB::transaction(function () use ($locationRequest, $data, $user) {
            if ($data['status'] === 'Disetujui') {
                WorkLocation::create([
                    'name' => $locationRequest->name,
                    'latitude' => $locationRequest->latitude,
                    'longitude' => $locationRequest->longitude,
                    'radius' => 100,
                    'status' => 'Aktif',
                    'payroll_location' => $data['payroll_location'],
                ]);
            }

            $locationRequest->update([
                'status' => $data['status'],
                'decided_by' => $user->id,
                'decided_at' => now(),
            ]);
        });

        return response()->noContent();
    }
    public function saveLocation(Request $request, ?WorkLocation $location = null)
    {

        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'radius' => ['required', 'integer', 'between:10,100000'],
            'status' => ['required', Rule::in(['Aktif', 'Nonaktif'])],
            'payroll_location' => ['required', Rule::in(['WS', 'LK'])],
        ]);

        $location ? $location->update($data) : WorkLocation::create($data);

        return response()->noContent();
    }
    public function assignShift(Request $request)
    {
        $data = $request->validate(['employee_id' => ['required', 'exists:employees,id'], 'shift_id' => ['required', 'exists:shifts,id']]);
        Employee::findOrFail($data['employee_id'])->forceFill(['shift_id' => $data['shift_id']])->save();

        return response()->noContent();
    }

    private function me(Request $request): Employee
    {
        $employee = Employee::where('user_id', $request->user()->id)->first();
        abort_unless($employee, 422, 'Akun ini tidak terhubung ke data karyawan.');

        return $employee;
    }

    private function late(?Shift $shift, string $time): int
    {
        if (! $shift) {
            return 0;
        }
        $minutes = fn ($t) => (int) substr($t, 0, 2) * 60 + (int) substr($t, 3, 2);
        $late = $minutes($time) - $minutes($shift->start_time);

        return $late > $shift->tolerance ? $late : 0;
    }

    // jarak dua koordinat dalam meter (haversine)
    private function distance($lat1, $lng1, $lat2, $lng2): float
    {
        $a = sin(deg2rad($lat2 - $lat1) / 2) ** 2
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin(deg2rad($lng2 - $lng1) / 2) ** 2;

        return 12742000 * asin(sqrt($a));
    }
}
