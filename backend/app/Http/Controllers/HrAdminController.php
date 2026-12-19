<?php

namespace App\Http\Controllers;

use App\Models\Announcement;
use App\Models\CompanyPolicy;
use App\Models\DisciplineRecord;
use App\Models\Employee;
use App\Models\EmployeeWarning;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/** HR Administration: pengumuman, kebijakan perusahaan, surat peringatan, riwayat kedisiplinan. */
class HrAdminController extends Controller
{
    private const TZ = 'Asia/Jakarta';
    private const ANN_CATEGORIES = ['Kebijakan', 'Payroll', 'Kesehatan', 'Operasional', 'Umum'];
    private const WARNING_TYPES = ['Teguran Lisan', 'SP 1', 'SP 2', 'SP 3'];

    public function index(Request $request)
    {
        $user = $request->user();
        $isHr = in_array($user->role, ['admin', 'hrd'], true);
        $me = Employee::where('user_id', $user->id)->first();
        $own = fn ($q) => $q->where('employee_id', $me?->id ?? 0);   // non-HRD hanya melihat catatan dirinya sendiri

        $announcements = Announcement::with('author:id,name')->when(! $isHr, fn ($q) => $q->where('status', 'Publikasi'))
            ->orderByRaw('coalesce(published_at, created_at) desc')->orderByDesc('id')->get()
            ->map(fn ($a) => [
                'id' => $a->id, 'number' => $a->number, 'title' => $a->title, 'category' => $a->category, 'status' => $a->status,
                'content' => $a->content, 'author' => $a->author?->name ?? '—',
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
            'employees' => $isHr ? Employee::where('status', 'Aktif')->orderBy('code')->get(['id', 'code', 'name']) : [],
        ];
    }

    public function saveAnnouncement(Request $request, ?Announcement $announcement = null)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'category' => ['required', Rule::in(self::ANN_CATEGORIES)],
            'status' => ['required', Rule::in(['Draft', 'Publikasi'])],
            'content' => ['required', 'string', 'max:5000'],
        ]);

        $firstPublication = $data['status'] === 'Publikasi'
            && (! $announcement || ! $announcement->published_at);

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

        if ($firstPublication) {
            $this->sendAnnouncementEmail($announcement);
        }

        return response()->noContent();
    }

    private function sendAnnouncementEmail(Announcement $announcement): void
    {
        $recipients = Employee::query()
            ->where('status', 'Aktif')
            ->whereNotNull('email')
            ->where('email', '!=', '')
            ->whereHas('user', fn ($query) => $query->where('is_active', true))
            ->pluck('email')
            ->map(fn ($email) => trim($email))
            ->filter()
            ->unique()
            ->values()
            ->all();

        if (! $recipients) {
            Log::warning('Pengumuman dipublikasikan tanpa penerima email aktif.', [
                'announcement_id' => $announcement->id,
                'announcement_number' => $announcement->number,
            ]);
            return;
        }

        $body = "Pengumuman HR\n\n"
            ."Judul: {$announcement->title}\n"
            ."Kategori: {$announcement->category}\n\n"
            ."{$announcement->content}\n";

        try {
            Mail::raw($body, function ($message) use ($recipients, $announcement) {
                $message->to($recipients)
                    ->subject('[Pengumuman HR] '.$announcement->title);
            });
        } catch (\Throwable $exception) {
            Log::error('Gagal mengirim email pengumuman HR.', [
                'announcement_id' => $announcement->id,
                'announcement_number' => $announcement->number,
                'error' => $exception->getMessage(),
            ]);
        }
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
