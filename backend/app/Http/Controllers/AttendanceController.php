<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use App\Models\AttendancePayrollInput;
use App\Models\AttendanceCorrection;
use App\Models\Employee;
use App\Models\Holiday;
use App\Models\LeaveRequest;
use App\Models\Overtime;
use App\Models\Shift;
use App\Models\WorkLocation;
use App\Models\WorkLocationRequest;
use App\Services\AttendanceReviewService;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AttendanceController extends Controller
{
    private const TZ = 'Asia/Jakarta';

    private function tbOvertimeFromClockOut(string $time): ?array
    {
        $time = substr($time, 0, 5);
        if ($time === '00:00') $time = '24:00';
        if (! preg_match('/^2[0-3]:[0-5]\d$/D', $time) && $time !== '24:00') return null;
        [$h, $m] = array_map('intval', explode(':', $time));
        $bucket = 1200 + intdiv(($h * 60 + $m) - 1200, 30) * 30;
        $clock = sprintf('%02d:%02d', intdiv($bucket, 60), $bucket % 60);
        $hours = ['20:00'=>1.5,'20:30'=>2.0,'21:00'=>2.5,'21:30'=>3.0,'22:00'=>3.5,'22:30'=>4.0,'23:00'=>4.5,'23:30'=>5.0,'24:00'=>5.5];
        return isset($hours[$clock]) ? ['clock_out'=>$time,'hours'=>$hours[$clock]] : null;
    }
    public function index(Request $request)
    {
        app(AttendanceReviewService::class)->queueUnclosed();
        $month = $request->validate(['month' => ['nullable', 'date_format:Y-m']])['month'] ?? now(self::TZ)->format('Y-m');
        $start = Carbon::parse($month.'-01');
        $user = $request->user();
        $me = Employee::where('user_id', $user->id)->first();
        // karyawan hanya melihat diri sendiri dan bawahan langsung
        $all = $user->hasHcmPermission('attendance-recap');
        $ids = $all ? null : Employee::where('id', $me?->id)->orWhere('manager_id', $me?->id ?? 0)->pluck('id');
        $scope = fn ($q) => $q->with('employee:id,code,name,manager_id')->when(! $all, fn ($q) => $q->whereIn('employee_id', $ids));

        $attendances = $scope(Attendance::query())
            ->with(['shift:id,name', 'clockInLocation:id,name,payroll_location', 'clockOutLocation:id,name,payroll_location'])
            ->whereBetween('date', [$start->toDateString(), $start->copy()->endOfMonth()->toDateString()])
            ->orderByDesc('date')->get();
        $approvedOvertimes = Overtime::query()
            ->where('status', 'Disetujui')
            ->whereBetween('work_date', [$start->toDateString(), $start->copy()->endOfMonth()->toDateString()])
            ->whereIn('employee_id', $attendances->pluck('employee_id')->unique())
            ->get(['employee_id', 'work_date'])
            ->mapWithKeys(fn (Overtime $overtime) => [
                $overtime->employee_id.'|'.$overtime->work_date->toDateString() => true,
            ]);
        $attendances->each(fn (Attendance $attendance) => $attendance->setAttribute(
            'has_approved_overtime',
            $approvedOvertimes->has($attendance->employee_id.'|'.substr((string) $attendance->date, 0, 10))
        ));

        $corrections = $scope(AttendanceCorrection::query())->latest('id')->limit(200)->get();
        $lateCorrections = $corrections->filter(fn (AttendanceCorrection $correction) =>
            $correction->type === 'Terlambat' && ! $correction->clock_out
        );
        if ($lateCorrections->isNotEmpty()) {
            $attendanceForCorrections = Attendance::query()
                ->whereIn('employee_id', $lateCorrections->pluck('employee_id')->unique())
                ->whereIn('date', $lateCorrections->pluck('date')->map(fn ($date) => substr((string) $date, 0, 10))->unique())
                ->whereNotNull('clock_out')
                ->get(['employee_id', 'date', 'shift_id', 'clock_out'])
                ->keyBy(fn (Attendance $row) => $row->employee_id.'|'.substr((string) $row->date, 0, 10).'|'.($row->shift_id ?? ''));
            $lateCorrections->each(function (AttendanceCorrection $correction) use ($attendanceForCorrections) {
                $key = $correction->employee_id.'|'.substr((string) $correction->date, 0, 10).'|'.($correction->shift_id ?? '');
                $clockOut = $attendanceForCorrections->get($key)?->clock_out;
                if ($clockOut) $correction->setAttribute('clock_out', $clockOut);
            });
        }

        return [
            'month' => $month,
            'today' => now(self::TZ)->toDateString(),
            'me' => $me?->id,
            'me_shift_id' => $me?->shift_id,
            'attendances' => $attendances,
            'daily_payroll_inputs' => AttendancePayrollInput::with('employee:id,code,name,manager_id')
                ->whereBetween('date', [
                    $start->toDateString(),
                    $start->copy()->endOfMonth()->toDateString(),
                ])
                ->when(! $all, fn ($q) => $q->whereIn('employee_id', $ids))
                ->orderBy('date')->get(),
            'corrections' => $corrections,
            'shifts' => Shift::orderBy('id')->get(),
            'locations' => WorkLocation::orderBy('name')->get(),
            'location_requests' => WorkLocationRequest::with('employee:id,code,name,manager_id')
                ->when(! $user->hasHcmPermission('work-locations'),
                    fn ($q) => $q->where('employee_id', $me?->id ?? 0))
                ->latest('id')->limit(200)->get(),
        ];
    }

    public function savePayrollInput(Request $request)
    {
        $data = $request->validate([
            'employee_id' => ['required', 'integer', 'exists:employees,id'],
            'date' => ['required', 'date', 'before_or_equal:today'],
            'end_date' => ['nullable', 'date', 'after_or_equal:date', 'before_or_equal:today'],
            'spr' => ['sometimes', 'integer', 'min:0'],
            'allowance_type' => ['required', 'in:supir,makan,telpon'],
            'allowance_qty' => ['required', 'integer', 'min:0'],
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
                match ($data['allowance_type']) {
                    'supir' => ['spr' => (int) $data['allowance_qty']],
                    'makan' => ['meal_allowance' => (int) $data['allowance_qty']],
                    'telpon' => ['telephone_allowance' => (int) $data['allowance_qty']],
                }
            );
            $count++;
            $date->addDay();
        }

        return [
            'message' => "Input tunjangan berhasil disimpan untuk {$count} hari.",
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
        $all = $user->hasHcmPermission('attendance-recap');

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

        app(AttendanceReviewService::class)->queueUnclosed();
        $attendanceRows = Attendance::whereIn('employee_id', $employeeIds)
            ->whereBetween('date', [$start->toDateString(), $end->toDateString()])
            ->where('review_status', 'Valid')
            ->whereNotNull('clock_in')
            ->whereNotNull('clock_out')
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
        app(AttendanceReviewService::class)->queueUnclosed();
        $employee = $this->me($request);

        $now = now(self::TZ);
        // absen masuk yang belum pulang (termasuk shift malam dari kemarin)
        $open = Attendance::where('employee_id', $employee->id)->whereNull('clock_out')
            ->where('review_status', 'Valid')
            ->where('date', '>=', $now->copy()->subDay()->toDateString())->latest('date')->first();
        $clockInput = $request->validate([
            'intent' => ['nullable', Rule::in(['in', 'out'])],
            'shift_id' => ['nullable', 'integer', 'exists:shifts,id'],
        ]);
        $intent = $clockInput['intent'] ?? null;
        if ($intent === 'out' && ! $open) {
            abort(422, 'Absen masuk belum terisi. Absen pulang tidak dapat dilakukan.');
        }

        $pos = $request->validate([
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'accuracy' => ['nullable', 'numeric', 'min:0', 'max:100000'],
            'location_id' => ['required', 'integer', 'exists:work_locations,id'],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);
        $chosen = WorkLocation::where('status', 'Aktif')->find($pos['location_id']);
        abort_unless($chosen, 422, 'Lokasi kerja yang dipilih sudah tidak aktif. Muat ulang halaman dan pilih lokasi aktif.');
        abort_unless(
            $this->distance($pos['latitude'], $pos['longitude'], $chosen->latitude, $chosen->longitude) <= $chosen->radius,
            422,
            'Anda berada di luar radius lokasi kerja.'
        );
        $locationName = $chosen->name;

        // Lokasi wajib dipilih dan divalidasi untuk absen masuk maupun pulang.
        $openShift = $open
            ? (Shift::find($open->shift_id) ?? Shift::find($employee->shift_id) ?? Shift::where('status', 'Aktif')->orderBy('id')->first())
            : null;
        $openOvernight = $openShift && $openShift->end_time < $openShift->start_time;
        if ($open && (substr($open->date, 0, 10) === $now->toDateString() || $openOvernight)) {
            if ($openShift) {
                $endAt = Carbon::parse(substr($open->date, 0, 10).' '.substr($openShift->end_time, 0, 5), self::TZ);
                if ($openOvernight) {
                    $endAt->addDay();
                }
                abort_if($now->lt($endAt), 422, 'Belum jam pulang ('.$endAt->format('H:i').'). Absen pulang dapat dilakukan setelah jam tersebut.');
            }
            $clockOut = $now->format('H:i');
            $open->update(['clock_out' => $clockOut, 'clock_out_location_id' => $chosen->id]);
            AttendanceCorrection::query()
                ->where('employee_id', $employee->id)
                ->where('date', substr((string) $open->date, 0, 10))
                ->where('shift_id', $open->shift_id)
                ->where('type', 'Terlambat')
                ->whereNull('clock_out')
                ->update(['clock_out' => $clockOut]);
            $overtime = $this->tbOvertimeFromClockOut($clockOut);
            if ($overtime) Overtime::where('employee_id', $employee->id)->whereDate('work_date', substr($open->date, 0, 10))->where('status', 'Disetujui')->update($overtime);

            return ['message' => 'Absen pulang tercatat.'];
        }

        abort_if($intent === 'out', 422, 'Absen masuk belum terisi. Absen pulang tidak dapat dilakukan.');

        $company = $request->validate([
            'company' => ['required', Rule::in(['TB', 'KKB'])],
        ])['company'];

        $shift = ! empty($clockInput['shift_id'])
            ? Shift::where('status', 'Aktif')->find($clockInput['shift_id'])
            : $this->shiftForTime($employee, $now->format('H:i'));
        abort_if(! empty($clockInput['shift_id']) && ! $shift, 422, 'Shift yang dipilih sudah tidak aktif. Muat ulang halaman dan pilih shift aktif.');
        $todayRows = Attendance::where('employee_id', $employee->id)
            ->where('date', $now->toDateString())->get(['id', 'shift_id']);
        $sameShiftAttendanceExists = $todayRows->contains(fn ($row) => $shift
            ? ((int) $row->shift_id === (int) $shift->id || (! $row->shift_id && (int) $employee->shift_id === (int) $shift->id))
            : true);
        abort_if($sameShiftAttendanceExists, 422, 'Absensi untuk shift ini hari ini sudah selesai.');

        $lateMinutes = $this->late($shift, $now->format('H:i'));
        Attendance::create([
            'employee_id' => $employee->id, 'company' => $company, 'shift_id' => $shift?->id, 'date' => $now->toDateString(), 'clock_in' => $now->format('H:i'),
            'late_minutes' => $lateMinutes, 'location_name' => $locationName,
            'payroll_location' => $chosen->payroll_location ?? 'WS',
            'clock_in_location_id' => $chosen->id,
        ]);

        // Keterlambatan otomatis masuk ke Koreksi Absensi (keterangan diisi karyawan, diputuskan HRD).
        if ($lateMinutes > 0) {
            $date = $now->toDateString();
            $existing = AttendanceCorrection::where('employee_id', $employee->id)
                ->where('date', $date)->where('shift_id', $shift?->id)->where('type', 'Terlambat')->first();
            if (! $existing) {
                AttendanceCorrection::create([
                    'employee_id' => $employee->id, 'shift_id' => $shift?->id, 'type' => 'Terlambat', 'date' => $date,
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
            'location_id' => [$isDinas ? 'required' : 'nullable', 'integer', 'exists:work_locations,id'],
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
            'location_id' => $data['location_id'] ?? null,
        ]);

        return response()->noContent(201);
    }

    public function decide(Request $request, AttendanceCorrection $correction)
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['Disetujui', 'Ditolak', 'Toleransi', 'Terlambat', 'Selesai'])],
            'reason' => ['nullable', 'string', 'max:500'],
            'clock_out' => ['nullable', 'date_format:H:i'],
        ]);
        $status = $data['status'];
        $isLateCorrection = ($correction->type ?? 'Koreksi') === 'Terlambat';
        $isUnclosed = $correction->type === 'Lupa Absen Pulang';
        if ($isUnclosed) {
            abort_unless($request->user()->hasHcmPermission('attendance-corrections'), 403, 'Akun ini tidak memiliki permission koreksi absensi.');
            abort_unless(in_array($status, ['Disetujui', 'Ditolak'], true), 422, 'Keputusan tidak valid.');
            abort_if($status === 'Disetujui' && empty($data['clock_out']), 422, 'Jam pulang wajib diisi saat menyetujui.');
        }
        abort_if(! $isLateCorrection && in_array($status, ['Toleransi', 'Terlambat', 'Selesai'], true), 422, 'Status tersebut hanya berlaku untuk review keterlambatan.');
        if ($isLateCorrection) {
            $status = match ($status) {
                'Disetujui', 'Toleransi' => 'Selesai',
                'Ditolak' => 'Terlambat',
                default => $status,
            };
            abort_if($status === 'Selesai' && trim($data['reason'] ?? '') === '', 422, 'Alasan toleransi wajib diisi.');
        }
        $user = $request->user();
        $me = Employee::where('user_id', $user->id)->value('id');
        $employee = $correction->employee;
        $isHrd = $user->hasHcmPermission('attendance-corrections');
        abort_unless($isHrd || ($me && $employee->manager_id === $me && $employee->id !== $me), 403, 'Hanya atasan langsung atau HRD.');
        abort_if(! $isHrd && $employee->id === $me, 403, 'Tidak bisa memutuskan pengajuan sendiri.');
        abort_if($correction->status !== 'Menunggu', 422, 'Sudah diputuskan.');
        if (! $isUnclosed && ! $isLateCorrection && $status === 'Disetujui' && $correction->type !== 'Dinas Luar Kota') {
            abort_if(Attendance::query()->where('employee_id', $employee->id)
                ->where('date', substr((string) $correction->date, 0, 10))
                ->whereIn('review_status', ['Menunggu', 'Ditolak'])->exists(), 422,
                'Selesaikan review absen pulang terlebih dahulu. Hari yang ditolak tidak dapat disahkan lewat koreksi biasa.');
        }

        DB::transaction(function () use ($correction, $employee, $status, $user, $data, $isLateCorrection, $isUnclosed) {
            $correction->update([
                'status' => $status,
                'decided_by' => $user->id,
                ...($isUnclosed && $status === 'Disetujui' ? ['clock_out' => $data['clock_out']] : []),
                ...($isLateCorrection && $status === 'Selesai' ? ['reason' => trim($data['reason'])] : []),
            ]);
            if ($isUnclosed) {
                $attendance = Attendance::findOrFail($correction->attendance_id);
                abort_unless($attendance->review_status === 'Menunggu', 422, 'Absensi ini sudah ditinjau.');
                $attendance->update($status === 'Disetujui'
                    ? ['clock_out' => $data['clock_out'], 'review_status' => 'Valid']
                    : ['review_status' => 'Ditolak']);
                return;
            }
            if ($isLateCorrection) {
                if ($status === 'Selesai') {
                    $shift = Shift::find($employee->shift_id) ?? Shift::orderBy('id')->first();
                    Attendance::where('employee_id', $employee->id)
                        ->where('date', substr($correction->date, 0, 10))
                        ->when($correction->shift_id, fn ($query) => $query->where('shift_id', $correction->shift_id))
                        ->update([
                            'clock_in' => $shift?->start_time ? substr($shift->start_time, 0, 5) : $correction->clock_in,
                            'late_minutes' => 0,
                        ]);
                }
                return;
            }

            $shift = Shift::find($employee->shift_id) ?? Shift::orderBy('id')->first();

            if (($correction->type ?? 'Koreksi') === 'Dinas Luar Kota') {
                $endDate = $correction->end_date ?: $correction->date;
                $this->assertDinasRangeAvailable($employee, $correction->date, $endDate, $correction->id);

                $date = Carbon::parse($correction->date);
                $lastDate = Carbon::parse($endDate);
                while ($date->lte($lastDate)) {
                    Attendance::create([
                        'employee_id' => $employee->id,
                        'shift_id' => $shift?->id,
                        'date' => $date->toDateString(),
                        'clock_in' => $correction->clock_in,
                        'clock_out' => $correction->clock_out,
                        'late_minutes' => $this->late($shift, $correction->clock_in),
                        'location_name' => 'Dinas Luar Kota',
                        'payroll_location' => 'LK',
                        'clock_in_location_id' => $correction->location_id,
                    ]);
                    $date->addDay();
                }
                return;
            }

            // Perilaku koreksi satu tanggal tetap seperti sebelumnya.
            $lateMinutes = $this->late($shift, $correction->clock_in);
            $attendanceValues = [
                'clock_in' => $correction->clock_in,
                'clock_out' => $correction->clock_out,
                'late_minutes' => $lateMinutes,
            ];
            if ($correction->location_id) {
                $attendanceValues['clock_in_location_id'] = $correction->location_id;
                $attendanceValues['location_name'] = WorkLocation::find($correction->location_id)?->name;
                $attendanceValues['payroll_location'] = WorkLocation::find($correction->location_id)?->payroll_location ?? 'WS';
            }
            Attendance::updateOrCreate(
                ['employee_id' => $employee->id, 'date' => substr($correction->date, 0, 10), 'shift_id' => $shift?->id],
                $attendanceValues
            );

            // Input absen manual yang telat juga otomatis masuk Koreksi Absensi sebagai Terlambat.
            if ($lateMinutes > 0) {
                $date = substr($correction->date, 0, 10);
                $existing = AttendanceCorrection::where('employee_id', $employee->id)
                    ->where('date', $date)->where('shift_id', $shift?->id)->where('type', 'Terlambat')->first();
                if (! $existing) {
                    AttendanceCorrection::create([
                        'employee_id' => $employee->id, 'shift_id' => $shift?->id, 'type' => 'Terlambat', 'date' => $date,
                        'clock_in' => $correction->clock_in, 'clock_out' => null, 'reason' => $correction->reason,
                    ]);
                }
            }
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
            'payroll_location' => ['nullable', Rule::in(['WS', 'LP', 'LK'])],
            'radius' => ['nullable', 'integer', 'between:10,100000'],
        ]);
        $status = $data['status'];

        $user = $request->user();
        abort_unless($user->hasHcmPermission('work-locations'), 403,
            'Akun ini tidak memiliki permission untuk mengelola lokasi kerja.');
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
            'payroll_location' => ['nullable', Rule::in(['WS', 'LP', 'LK'])],
        ]);
        $data['payroll_location'] ??= 'WS';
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
        abort_if($correction->type === 'Lupa Absen Pulang', 422, 'Catatan review absen pulang tidak dapat dihapus.');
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

    private function shiftForTime(Employee $employee, string $time): ?Shift
    {
        $minutes = fn ($value) => (int) substr($value, 0, 2) * 60 + (int) substr($value, 3, 2);
        $nowMinutes = $minutes($time);
        $shifts = Shift::where('status', 'Aktif')->orderBy('id')->get();
        $matching = $shifts->filter(function (Shift $shift) use ($minutes, $nowMinutes) {
            $start = $minutes($shift->start_time);
            $end = $minutes($shift->end_time);
            $startWindow = ($start - (int) $shift->tolerance + 1440) % 1440;
            $overnight = $end < $start;

            return $overnight
                ? ($nowMinutes >= $startWindow || $nowMinutes < $end)
                : ($nowMinutes >= max(0, $start - (int) $shift->tolerance) && $nowMinutes < $end);
        });

        $assigned = $shifts->firstWhere('id', $employee->shift_id) ?? Shift::find($employee->shift_id);
        return ($assigned ? $matching->firstWhere('id', $assigned->id) : null)
            ?? $matching->first()
            ?? $assigned
            ?? $shifts->first();
    }

    private function late(?Shift $shift, string $time): int
    {
        if (! $shift) {
            return 0;
        }
        $minutes = fn ($t) => (int) substr($t, 0, 2) * 60 + (int) substr($t, 3, 2);
        $late = $minutes($time) - $minutes($shift->start_time);
        if ($shift->end_time < $shift->start_time && $minutes($time) < $minutes($shift->start_time)) {
            $late += 1440;
        }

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
