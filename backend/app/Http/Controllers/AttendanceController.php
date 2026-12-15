<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use App\Models\AttendanceCorrection;
use App\Models\Employee;
use App\Models\Shift;
use App\Models\WorkLocation;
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
            'corrections' => $scope(AttendanceCorrection::query())->latest('id')->limit(200)->get(),
            'shifts' => Shift::orderBy('id')->get(),
            'locations' => WorkLocation::orderBy('name')->get(),
        ];
    }

    public function clock(Request $request)
    {
        $employee = $this->me($request);
        $locationName = 'Lokal (GPS nonaktif)';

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

        abort_if(Attendance::where('employee_id', $employee->id)->where('date', $now->toDateString())->exists(), 422, 'Absensi hari ini sudah lengkap.');
        Attendance::create([
            'employee_id' => $employee->id, 'date' => $now->toDateString(), 'clock_in' => $now->format('H:i'),
            'late_minutes' => $this->late($shift, $now->format('H:i')), 'location_name' => $locationName,
        ]);

        return ['message' => 'Absen masuk tercatat.'];
    }

    public function storeCorrection(Request $request)
    {
        $data = $request->validate([
            'date' => ['required', 'date', 'before_or_equal:'.now(self::TZ)->toDateString()],
            'clock_in' => ['required', 'date_format:H:i'],
            'clock_out' => ['nullable', 'date_format:H:i'],
            'reason' => ['required', 'string', 'max:500'],
        ]);
        AttendanceCorrection::create($data + ['employee_id' => $this->me($request)->id]);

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
            if ($status === 'Disetujui') {
                $shift = Shift::find($employee->shift_id) ?? Shift::orderBy('id')->first();
                Attendance::updateOrCreate(
                    ['employee_id' => $employee->id, 'date' => substr($correction->date, 0, 10)],
                    ['clock_in' => $correction->clock_in, 'clock_out' => $correction->clock_out, 'late_minutes' => $this->late($shift, $correction->clock_in)]
                );
            }
        });

        return response()->noContent();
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
