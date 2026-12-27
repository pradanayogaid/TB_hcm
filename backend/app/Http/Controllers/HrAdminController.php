<?php

namespace App\Http\Controllers;

use App\Models\Announcement;
use App\Models\CompanyPolicy;
use App\Models\DisciplineRecord;
use App\Models\Employee;
use App\Models\EmployeeWarning;
use App\Mail\AnnouncementPublished;
use App\Support\BroadcastMailSettings;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** HR Administration: pengumuman, kebijakan perusahaan, surat peringatan, riwayat kedisiplinan. */
class HrAdminController extends Controller
{
    private const TZ = 'Asia/Jakarta';
    private const ANN_CATEGORIES = ['Kebijakan', 'Payroll', 'Kesehatan', 'Operasional', 'Umum'];
    private const WARNING_TYPES = ['Teguran Lisan', 'SP 1', 'SP 2', 'SP 3'];

    public function index(Request $request)
    {
        $user = $request->user();
        $isHr = $user->hasAnyHcmPermission(['announcements', 'company-policies', 'warning-letters', 'discipline-history']);
        $me = Employee::where('user_id', $user->id)->first();
        $own = fn ($q) => $q->where('employee_id', $me?->id ?? 0);   // non-HRD hanya melihat catatan dirinya sendiri

        $announcements = Announcement::with('author:id,name')->when(! $isHr, fn ($q) => $q->where('status', 'Publikasi'))
            ->orderByRaw('coalesce(published_at, created_at) desc')->orderByDesc('id')->get()
            ->map(fn ($a) => [
                'id' => $a->id, 'number' => $a->number, 'title' => $a->title, 'category' => $a->category, 'status' => $a->status,
                'content' => $a->content, 'author' => $a->author?->name ?? '—',
                'recipient_employee_ids' => $a->recipient_employee_ids ?? [],
                'broadcast_queued_at' => $a->broadcast_queued_at?->setTimezone(self::TZ)->toIso8601String(),
                'date' => ($a->published_at ?? $a->created_at)->setTimezone(self::TZ)->toDateString(),
            ]);

        $policies = CompanyPolicy::when(! $isHr, fn ($q) => $q->where('status', 'Aktif'))->orderBy('name')->get();
        $warnings = EmployeeWarning::with('employee:id,code,name')->when(! $isHr, $own)->orderByDesc('issued_on')->orderByDesc('id')->get();
        $records = DisciplineRecord::with('employee:id,code,name', 'warning')->when(! $isHr, $own)
            ->orderByDesc('occurred_on')->orderByDesc('id')->get()
            ->map(fn ($r) => [
                'id' => $r->id, 'employee' => $r->employee, 'event' => $r->event, 'category' => $r->category,
                'date' => $r->occurred_on->toDateString(), 'action' => $r->action,
                'status' => $r->warning ? $r->warning->status : $r->status, 'warning_id' => $r->warning_id,
            ]);

        return [
            'me' => $me?->id,
            'is_hr' => $isHr,
            'announcements' => $announcements,
            'policies' => $policies,
            'warnings' => $warnings,
            'records' => $records,
            'employees' => $isHr ? Employee::query()->where('status', 'Aktif')
                ->whereNotNull('email')->where('email', '!=', '')
                ->whereHas('user', fn ($query) => $query->where('is_active', true))
                ->orderBy('name')->get(['id', 'code', 'name', 'email']) : [],
        ];
    }

    public function saveAnnouncement(Request $request, ?Announcement $announcement = null)
    {
        app(BroadcastMailSettings::class)->apply();

        if ($announcement?->status === 'Publikasi') {
            throw ValidationException::withMessages(['announcement' => 'Pengumuman yang sudah dipublikasikan terkunci. Buat pengumuman baru untuk koreksi informasi.']);
        }

        $data = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'category' => ['required', Rule::in(self::ANN_CATEGORIES)],
            'status' => ['required', Rule::in(['Draft', 'Publikasi'])],
            'content' => ['required', 'string', 'max:5000'],
            'recipient_employee_ids' => ['nullable', 'array', 'max:500'],
            'recipient_employee_ids.*' => ['required', 'integer', 'distinct', 'exists:employees,id'],
        ]);

        if ($data['status'] === 'Publikasi' && (
            config('mail.default') !== 'smtp'
            || ! config('mail.mailers.smtp.username')
            || ! config('mail.mailers.smtp.password')
        )) {
            throw ValidationException::withMessages([
                'recipient_employee_ids' => 'SMTP Gmail belum siap. Isi MAIL_USERNAME dan App Password pada backend/.env, lalu bersihkan cache konfigurasi sebelum memublikasikan.',
            ]);
        }

        $recipientIds = collect($data['recipient_employee_ids'] ?? [])->map(fn ($id) => (int) $id)->unique()->values()->all();
        if ($data['status'] === 'Publikasi' && ! $recipientIds) {
            throw ValidationException::withMessages(['recipient_employee_ids' => 'Pilih minimal satu penerima email sebelum publikasi.']);
        }
        $recipients = $this->resolveAnnouncementRecipients($recipientIds);
        if ($data['status'] === 'Publikasi' && ! $recipients) {
            throw ValidationException::withMessages(['recipient_employee_ids' => 'Email penerima terpilih tidak aktif atau tidak tersedia.']);
        }
        $data['recipient_employee_ids'] = $recipientIds;

        $firstPublication = $data['status'] === 'Publikasi'
            && (! $announcement || $announcement->status !== 'Publikasi');

        if ($announcement) {
            if ($firstPublication) {
                $data['published_at'] = now();
            }
            $announcement->update($data);
            $announcement->refresh();
        } else {
            $announcement = Announcement::create($data + [
                'number' => $this->nextNumber(Announcement::class, 'ANN-'.now(self::TZ)->year.'-'),
                'author_id' => $request->user()->id,
                'published_at' => $firstPublication ? now() : null,
            ]);
        }

        $queued = 0;
        if ($firstPublication) {
            $queued = $this->queueAnnouncementEmail($announcement, $recipients);
            if ($queued > 0) $announcement->update(['broadcast_queued_at' => now()]);
        }

        return response()->json(['queued_recipients' => $queued]);
    }

    private function resolveAnnouncementRecipients(array $employeeIds): array
    {
        if (! $employeeIds) return [];

        $employees = Employee::query()->whereIn('id', $employeeIds)
            ->where('status', 'Aktif')->whereNotNull('email')->where('email', '!=', '')
            ->whereHas('user', fn ($query) => $query->where('is_active', true))
            ->get(['id', 'email']);
        if ($employees->count() !== count($employeeIds)) {
            throw ValidationException::withMessages(['recipient_employee_ids' => 'Daftar penerima memuat karyawan yang tidak aktif atau tidak memiliki email aktif.']);
        }

        return $employees->pluck('email')->map(fn ($email) => trim($email))->filter()->unique()->values()->all();
    }

    private function queueAnnouncementEmail(Announcement $announcement, array $recipients): int
    {
        $queued = 0;
        try {
            foreach ($recipients as $recipient) {
                Mail::to($recipient)->queue(new AnnouncementPublished(
                    number: $announcement->number,
                    title: $announcement->title,
                    category: $announcement->category,
                    content: $announcement->content,
                ));
                $queued++;
            }
        } catch (\Throwable $exception) {
            Log::error('Gagal mengantre email pengumuman HR.', [
                'announcement_id' => $announcement->id,
                'announcement_number' => $announcement->number,
                'queued_recipients' => $queued,
                'error' => $exception->getMessage(),
            ]);
            throw $exception;
        }

        return $queued;
    }

    public function savePolicy(Request $request, ?CompanyPolicy $policy = null)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150', Rule::unique('company_policies', 'name')->ignore($policy?->id)],
            'category' => ['required', 'string', 'max:50'],
            'owner' => ['required', 'string', 'max:50'],
            'content' => ['nullable', 'string', 'max:20000'],
            'status' => ['required', Rule::in(['Aktif', 'Review', 'Nonaktif'])],
        ]);
        $data['updated_by'] = $request->user()->id;

        if ($policy) {
            if (($data['content'] ?? null) !== $policy->content) {
                $data['version'] = $policy->version + 1;
            }
            $policy->update($data);
        } else {
            CompanyPolicy::create($data);
        }

        return response()->noContent();
    }

    public function storeWarning(Request $request)
    {
        $data = $request->validate([
            'employee_id' => ['required', 'exists:employees,id'],
            'type' => ['required', Rule::in(self::WARNING_TYPES)],
            'issued_on' => ['required', 'date_format:Y-m-d'],
            'valid_until' => ['required', 'date_format:Y-m-d', 'after_or_equal:issued_on'],
            'reason' => ['required', 'string', 'max:500'],
        ]);

        $warning = DB::transaction(function () use ($request, $data) {
            $warning = EmployeeWarning::create($data + [
                'number' => $this->nextNumber(EmployeeWarning::class, 'SP-'.now(self::TZ)->year.'-'),
                'issued_by' => $request->user()->id,
            ]);
            // setiap surat peringatan otomatis masuk riwayat kedisiplinan
            DisciplineRecord::create([
                'employee_id' => $warning->employee_id, 'warning_id' => $warning->id, 'event' => Str::limit($data['reason'], 200, ''),
                'category' => 'Kedisiplinan', 'occurred_on' => $data['issued_on'], 'action' => $data['type'], 'created_by' => $request->user()->id,
            ]);

            return $warning;
        });

        return response()->json($warning->load('employee:id,code,name'), 201);
    }

    public function revokeWarning(Request $request, EmployeeWarning $warning)
    {
        $data = $request->validate(['reason' => ['required', 'string', 'max:300']]);
        abort_if($warning->revoked_at, 422, 'Surat peringatan sudah dicabut.');
        $warning->update(['revoked_at' => now(), 'revoked_reason' => $data['reason'], 'revoked_by' => $request->user()->id]);

        return response()->noContent();
    }

    public function storeRecord(Request $request)
    {
        $data = $request->validate([
            'employee_id' => ['required', 'exists:employees,id'],
            'event' => ['required', 'string', 'max:200'],
            'category' => ['required', Rule::in(['Kedisiplinan', 'Administrasi', 'Penghargaan'])],
            'occurred_on' => ['required', 'date_format:Y-m-d'],
            'action' => ['required', 'string', 'max:100'],
            'status' => ['required', Rule::in(['Aktif', 'Selesai'])],
        ]);
        DisciplineRecord::create($data + ['created_by' => $request->user()->id]);

        return response()->noContent();
    }

    private function nextNumber(string $modelClass, string $prefix): string
    {
        $last = $modelClass::where('number', 'like', $prefix.'%')->orderByDesc('number')->value('number');

        return $prefix.str_pad(($last ? (int) substr($last, strlen($prefix)) : 0) + 1, 3, '0', STR_PAD_LEFT);
    }
}
