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
            'end_date' => ['nullable', 'date', 'after_or_equal:date'],
            'spr' => ['required', 'integer', 'min:0'],
            'lp' => ['required', 'integer', 'min:0'],
        ]);

        $start = Carbon::parse($data['date']);
        $end = isset($data['end_date']) ? Carbon::parse($data['end_date']) : $start->copy();
        abort_if($start->diffInDays($end) > 366, 422, 'Rentang tanggal maksimal 366 hari.');

        $input = null;
        $count = 0;
        $date = $start->copy();
        while ($date->lte($end)) {
            $input = AttendancePayrollInput::updateOrCreate(
                [
                    'employee_id' => $data['employee_id'],
                    'date' => $date->toDateString(),
                ],
                [
                    'spr' => (int) $data['spr'],
                    'lp' => (int) $data['lp'],
                ]
            );
            $count++;
            $date->addDay();
        }

        return [
            'message' => "Input SPR dan LP berhasil disimpan untuk {$count} hari.",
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

        $now = now(self::TZ);
        // absen masuk yang belum pulang (termasuk shift malam dari kemarin)
        $open = Attendance::where('employee_id', $employee->id)->whereNull('clock_out')
            ->where('date', '>=', $now->copy()->subDay()->toDateString())->latest('date')->first();
        $shift = Shift::find($employee->shift_id) ?? Shift::where('status', 'Aktif')->orderBy('id')->first();
        $overnight = $shift && $shift->end_time < $shift->start_time;

        $intent = $request->validate(['intent' => ['nullable', Rule::in(['in', 'out'])]])['intent'] ?? null;

        // Absen pulang tidak memerlukan pemilihan lokasi ulang,
        // tetapi hanya dapat dilakukan setelah jam pulang shift.
        if ($open && (substr($open->date, 0, 10) === $now->toDateString() || $overnight)) {
            if ($shift) {
                $endAt = Carbon::parse(substr($open->date, 0, 10).' '.substr($shift->end_time, 0, 5), self::TZ);
                if ($overnight) {
                    $endAt->addDay();
                }
                abort_if($now->lt($endAt), 422, 'Belum jam pulang ('.$endAt->format('H:i').'). Absen pulang dapat dilakukan setelah jam tersebut.');
            }
            $open->update(['clock_out' => $now->format('H:i')]);

            return ['message' => 'Absen pulang tercatat.'];
        }

        abort_if($intent === 'out', 422, 'Absen masuk belum terisi. Absen pulang tidak dapat dilakukan.');

        abort_if(Attendance::where('employee_id', $employee->id)->where('date', $now->toDateString())->exists(), 422, 'Absensi hari ini sudah lengkap.');

        $locationName = 'Lokal (GPS nonaktif)';
        $pos = $request->validate([
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'accuracy' => ['nullable', 'numeric', 'min:0', 'max:100000'],
            'location_id' => ['nullable', 'integer', 'exists:work_locations,id'],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        if ($pos['latitude'] !== null && $pos['longitude'] !== null) {
            $locations = WorkLocation::where('status', 'Aktif')->get();
            $chosen = $locations->firstWhere('id', (int) ($pos['location_id'] ?? 0));
            $match = $chosen
                ? ($this->distance($pos['latitude'], $pos['longitude'], $chosen->latitude, $chosen->longitude) <= $chosen->radius ? $chosen : null)
                : $locations->first(
                    fn ($l) => $this->distance($pos['latitude'], $pos['longitude'], $l->latitude, $l->longitude) <= $l->radius
                );
            abort_unless($match, 422, 'Anda berada di luar radius lokasi kerja.');
            $locationName = $match->name;
        } else {
            // Tanpa koordinat hanya diizinkan di environment lokal (demo tanpa GPS).
            abort_unless(app()->environment('local'), 422, 'Koordinat GPS wajib diisi untuk absen masuk.');
        }
        $lateMinutes = $this->late($shift, $now->format('H:i'));
        Attendance::create([
            'employee_id' => $employee->id, 'date' => $now->toDateString(), 'clock_in' => $now->format('H:i'),
            'late_minutes' => $lateMinutes, 'location_name' => $locationName,
        ]);

        // Keterlambatan otomatis masuk ke Koreksi Absensi (keterangan diisi karyawan, diputuskan HRD).
        if ($lateMinutes > 0) {
            $date = $now->toDateString();
            $existing = AttendanceCorrection::where('employee_id', $employee->id)
                ->where('date', $date)->where('type', 'Terlambat')->first();
            if (! $existing) {
                AttendanceCorrection::create([
                    'employee_id' => $employee->id, 'type' => 'Terlambat', 'date' => $date,
                    'clock_in' => $now->format('H:i'), 'clock_out' => null, 'reason' => $pos['reason'] ?? '',
                ]);
            } elseif ($existing->status === 'Menunggu' && trim($pos['reason'] ?? '') !== '') {
                $existing->update(['reason' => $pos['reason'], 'clock_in' => $now->format('H:i')]);
            }
        }

        return ['message' => 'Absen masuk tercatat.'];
    }

    public function storeCorrection(Request $request)
    {
        $type = $request->input('type', 'Koreksi');
        $isDinas = $type === 'Dinas Luar Kota';
        $data = $request->validate([
            'type' => ['sometimes', Rule::in(['Koreksi', 'Dinas Luar Kota'])],
            'date' => $isDinas
                ? ['required', 'date']
                : ['required', 'date', 'before_or_equal:'.now(self::TZ)->toDateString()],
            'end_date' => [$isDinas ? 'required' : 'nullable', 'date', 'after_or_equal:date'],
            'clock_in' => ['required', 'date_format:H:i'],
            'clock_out' => [$isDinas ? 'required' : 'nullable', 'date_format:H:i'],
            'reason' => ['required', 'string', 'max:500'],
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
        ]);

        return response()->noContent(201);
    }

    public function decide(Request $request, AttendanceCorrection $correction)
    {
        $status = $request->validate(['status' => ['required', Rule::in(['Disetujui', 'Ditolak'])]])['status'];
        $user = $request->user();
        $me = Employee::where('user_id', $user->id)->value('id');
        $employee = $correction->employee;
        abort_if($employee->id === $me, 403, 'Tidak bisa memutuskan pengajuan sendiri.');
        abort_unless(in_array($user->role, ['admin', 'hrd'], true) || ($me && $employee->manager_id === $me), 403, 'Hanya atasan langsung atau HRD.');
        abort_if($correction->status !== 'Menunggu', 422, 'Sudah diputuskan.');

        DB::transaction(function () use ($correction, $employee, $status, $user) {
            $correction->update(['status' => $status, 'decided_by' => $user->id]);
            if ($status !== 'Disetujui') {
                return;
            }

            $shift = Shift::find($employee->shift_id) ?? Shift::orderBy('id')->first();

            if (($correction->type ?? 'Koreksi') === 'Terlambat') {
                // Keterangan keterlambatan diterima HRD: menit telat dihapus.
                // Ditolak tidak mengubah absensi (telat tetap tercatat).
                Attendance::where('employee_id', $employee->id)
                    ->where('date', substr($correction->date, 0, 10))
                    ->update(['late_minutes' => 0]);

                return;
            }

            if (($correction->type ?? 'Koreksi') === 'Dinas Luar Kota') {
                $endDate = $correction->end_date ?: $correction->date;
                $this->assertDinasRangeAvailable($employee, $correction->date, $endDate, $correction->id);

                $date = Carbon::parse($correction->date);
                $lastDate = Carbon::parse($endDate);
                while ($date->lte($lastDate)) {
                    Attendance::create([
                        'employee_id' => $employee->id,
                        'date' => $date->toDateString(),
                        'clock_in' => $correction->clock_in,
                        'clock_out' => $correction->clock_out,
                        'late_minutes' => $this->late($shift, $correction->clock_in),
                        'location_name' => 'Dinas Luar Kota',
                    ]);
                    $date->addDay();
                }
                return;
            }

            // Perilaku koreksi satu tanggal tetap seperti sebelumnya.
            $lateMinutes = $this->late($shift, $correction->clock_in);
            Attendance::updateOrCreate(
                ['employee_id' => $employee->id, 'date' => substr($correction->date, 0, 10)],
                ['clock_in' => $correction->clock_in, 'clock_out' => $correction->clock_out, 'late_minutes' => $lateMinutes]
            );

            // Input absen manual yang telat juga otomatis masuk Koreksi Absensi sebagai Terlambat.
            if ($lateMinutes > 0) {
                $date = substr($correction->date, 0, 10);
                $existing = AttendanceCorrection::where('employee_id', $employee->id)
                    ->where('date', $date)->where('type', 'Terlambat')->first();
                if (! $existing) {
                    AttendanceCorrection::create([
                        'employee_id' => $employee->id, 'type' => 'Terlambat', 'date' => $date,
                        'clock_in' => $correction->clock_in, 'clock_out' => null, 'reason' => $correction->reason,
                    ]);
                }
            }
        });

        return response()->noContent();
    }

    public function updateCorrectionReason(Request $request, AttendanceCorrection $correction)
    {
        $data = $request->validate(['reason' => ['required', 'string', 'max:500']]);
        $employee = $this->me($request);
        abort_unless($correction->employee_id === $employee->id, 403, 'Keterangan hanya bisa diisi oleh karyawan yang bersangkutan.');
        abort_unless(($correction->type ?? '') === 'Terlambat' && $correction->status === 'Menunggu', 422, 'Keterangan hanya dapat diisi untuk koreksi terlambat yang masih menunggu.');
        $correction->update(['reason' => $data['reason']]);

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
            'accuracy' => ['nullable', 'numeric', 'min:0', 'max:100000'],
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
        $data = $request->validate([
            'status' => ['required', Rule::in(['Disetujui', 'Ditolak'])],
            'payroll_location' => ['nullable', Rule::in(['WS', 'LK'])],
            'radius' => ['nullable', 'integer', 'between:10,100000'],
        ]);
        $status = $data['status'];

        $user = $request->user();
        abort_unless(in_array($user->role, ['admin', 'hrd'], true), 403,
            'Hanya Admin atau HRD yang dapat memutuskan pengajuan lokasi.');
        abort_if($locationRequest->status !== 'Menunggu', 422, 'Pengajuan sudah diputuskan.');

        DB::transaction(function () use ($locationRequest, $status, $data, $user) {
            if ($status === 'Disetujui') {
                WorkLocation::create([
                    'name' => $locationRequest->name,
                    'latitude' => $locationRequest->latitude,
                    'longitude' => $locationRequest->longitude,
                    'radius' => $data['radius'] ?? 100,
                    'payroll_location' => $data['payroll_location'] ?? 'WS',
                    'status' => 'Aktif',
                ]);
            }

            $locationRequest->update([
                'status' => $status,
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
        ]);
        $location ? $location->update($data) : WorkLocation::create($data);

        return response()->noContent();
    }

    public function deleteLocation(WorkLocation $location)
    {
        $location->delete();

        return response()->noContent();
    }

    public function deleteAttendance(Attendance $attendance)
    {
        $attendance->delete();

        return response()->noContent();
    }

    public function deleteCorrection(AttendanceCorrection $correction)
    {
        $correction->delete();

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
