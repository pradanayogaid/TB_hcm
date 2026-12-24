<?php

namespace App\Http\Controllers;

use App\Models\ApplicantAccount;
use App\Models\ApplicantDocument;
use App\Models\ApplicantProfileDocument;
use App\Models\Employee;
use App\Models\EmployeeContract;
use App\Models\EmployeeDocument;
use App\Models\EmployeeHistory;
use App\Models\OfferingLetter;
use App\Models\Position;
use App\Models\RecruitmentApplicant;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

// Offering letter: dibuat HRD/admin, dikonfirmasi pelamar lewat portal /karir.
class OfferingLetterController extends Controller
{
    private const STAGES = ['Screening', 'Interview', 'Offering', 'Diterima', 'Ditolak'];

    private const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

    private const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

    public function index()
    {
        $rows = OfferingLetter::with(['applicant:id,code,name,email,phone,vacancy_id,stage', 'applicant.vacancy:id,code,title'])
            ->orderByDesc('letter_date')->orderByDesc('id')
            ->get()
            ->map(fn (OfferingLetter $o) => $this->toHcm($o));

        return ['offering_letters' => $rows];
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);

        $applicant = RecruitmentApplicant::with('vacancy')->findOrFail($data['applicant_id']);

        abort_unless(
            $applicant->stage === 'Offering',
            422,
            'Pelamar belum lolos ke tahap Offering. Set tahap seleksi pelamar ke Offering terlebih dahulu.'
        );
        abort_if(
            OfferingLetter::where('applicant_id', $applicant->id)->where('status', 'Terkirim')->exists(),
            422,
            'Pelamar ini masih punya offering letter yang menunggu konfirmasi.'
        );

        $letter = OfferingLetter::create($this->payload($data, $applicant) + [
            'number' => $this->nextNumber(),
            'status' => 'Draft',
            'created_by' => $request->user()->id,
        ]);

        return response()->json($this->toHcm($letter->load('applicant.vacancy')), 201);
    }

    public function update(Request $request, OfferingLetter $offeringLetter)
    {
        abort_if($offeringLetter->status !== 'Draft', 422, 'Surat yang sudah dikirim tidak dapat diubah.');

        $data = $this->validated($request);
        $applicant = RecruitmentApplicant::with('vacancy')->findOrFail($data['applicant_id']);

        $offeringLetter->update($this->payload($data, $applicant));

        return $this->toHcm($offeringLetter->load('applicant.vacancy'));
    }

    public function send(OfferingLetter $offeringLetter)
    {
        abort_if($offeringLetter->status !== 'Draft', 422, 'Surat ini sudah dikirim.');

        $offeringLetter->update(['status' => 'Terkirim']);

        $applicant = $offeringLetter->applicant;
        if ($applicant && $applicant->stage === 'Offering') {
            $applicant->update(['status' => 'Proses']);
        }

        return ['message' => 'Offering letter dikirim ke pelamar. Pelamar dapat membuka dan mengonfirmasinya di portal karier.', 'offering_letter' => $this->toHcm($offeringLetter->load('applicant.vacancy'))];
    }

    public function destroy(OfferingLetter $offeringLetter)
    {
        abort_if($offeringLetter->status !== 'Draft', 422, 'Surat yang sudah dikirim tidak dapat dihapus.');

        $offeringLetter->delete();

        return response()->noContent();
    }

    // Halaman surat untuk dicetak (PDF via print browser).
    public function document(Request $request, OfferingLetter $offeringLetter)
    {
        return $this->renderDocument(
            $offeringLetter->load('applicant.vacancy'),
            $request->boolean('signed', true)
        );
    }

    // Surat untuk akun pelamar portal karier (Bearer token), hanya miliknya sendiri.
    public function documentAccount(Request $request)
    {
        $data = $request->validate([
            'offering_id' => ['required', 'integer'],
            'signed' => ['nullable', 'boolean'],
        ]);

        $letter = OfferingLetter::with('applicant.vacancy')->findOrFail($data['offering_id']);

        abort_unless(
            $letter->applicant && $letter->applicant->applicant_account_id === $request->user()->id,
            403,
            'Offering letter ini bukan milik akun kamu.'
        );

        return $this->renderDocument($letter, (bool) ($data['signed'] ?? true));
    }

    private function renderDocument(OfferingLetter $letter, bool $showSignature = true)
    {
        return view('offering-letter', [
            'letter' => $letter,
            'applicant' => $letter->applicant,
            'vacancy' => $letter->applicant?->vacancy,
            'terbilang' => $this->terbilang((int) $letter->salary),
            'showSignature' => $showSignature,
        ]);
    }

    // Konfirmasi pelamar dari portal karier (token pelacakan lamaran).
    public function respond(Request $request)
    {
        $data = $request->validate([
            'tracking_token' => ['required', 'string', 'size:64'],
            'decision' => ['required', Rule::in(['terima', 'tolak'])],
            'reason' => ['nullable', 'string', 'max:1000'],
        ]);

        $applicant = RecruitmentApplicant::with('vacancy')
            ->where('tracking_token_hash', hash('sha256', $data['tracking_token']))
            ->first();

        abort_unless($applicant, 404, 'Referensi lamaran tidak ditemukan.');

        $letter = OfferingLetter::where('applicant_id', $applicant->id)
            ->where('status', 'Terkirim')
            ->latest('id')
            ->first();

        abort_unless($letter, 422, 'Belum ada offering letter yang menunggu konfirmasi.');

        return $this->applyResponse($letter, $data['decision'] === 'terima', $data['reason'] ?? null);
    }

    // Konfirmasi offering dari akun pelamar portal karier (Bearer token).
    public function respondAccount(Request $request)
    {
        $data = $request->validate([
            'offering_id' => ['required', 'integer'],
            'decision' => ['required', Rule::in(['terima', 'tolak'])],
            'reason' => ['nullable', 'string', 'max:1000'],
            'signature' => ['nullable', 'file', 'mimes:png,jpg,jpeg', 'max:2048'],
        ]);

        abort_if(
            $data['decision'] === 'terima' && ! $request->hasFile('signature'),
            422,
            'Tanda tangan wajib diunggah sebelum menyetujui offering letter.'
        );

        $letter = OfferingLetter::with('applicant.vacancy')->findOrFail($data['offering_id']);

        abort_unless(
            $letter->applicant && $letter->applicant->applicant_account_id === $request->user()->id,
            403,
            'Offering letter ini bukan milik akun kamu.'
        );
        abort_unless($letter->status === 'Terkirim', 422, 'Offering letter ini tidak menunggu konfirmasi.');

        return $this->applyResponse($letter, $data['decision'] === 'terima', $data['reason'] ?? null, $request->file('signature'));
    }

    private function applyResponse(OfferingLetter $letter, bool $accepted, ?string $reason, $signature = null): array
    {
        $attributes = [
            'status' => $accepted ? 'Disetujui' : 'Ditolak',
            'rejection_reason' => $accepted ? null : $reason,
            'responded_at' => now(),
        ];

        // Tanda tangan digital hanya disimpan untuk penerimaan.
        if ($accepted && $signature) {
            $attributes['signature_path'] = $signature->store('signatures', 'public');
            $attributes['signed_at'] = now();
        }

        $letter->update($attributes);

        $applicant = $letter->applicant;
        $applicant->update([
            'stage' => $accepted ? 'Diterima' : 'Ditolak',
            'status' => 'Selesai',
        ]);
        $applicant->refresh();

        // Pelamar yang menyetujui offering otomatis menjadi karyawan baru.
        if ($accepted) {
            try {
                $this->provisionEmployee($letter->fresh());
            } catch (\Throwable $e) {
                report($e);
            }
        }

        return [
            'message' => $accepted
                ? 'Selamat! Konfirmasi diterima. Data kamu sudah masuk sebagai karyawan; tim HRD akan melengkapi proses selanjutnya.'
                : 'Konfirmasi penolakan tersimpan. Terima kasih atas respons kamu.',
            'application_code' => $applicant->code,
            'name' => $applicant->name,
            'vacancy' => $applicant->vacancy?->title,
            'applied' => $applicant->applied_at?->format('Y-m-d'),
            'stage' => $applicant->stage,
            'status' => $applicant->status,
            'offering' => $this->publicOffering($letter->fresh()),
        ];
    }

    // Buat karyawan + akun login + kontrak kerja dari offering yang disetujui.
    private function provisionEmployee(OfferingLetter $letter): ?Employee
    {
        $applicant = $letter->applicant;
        if (! $applicant) {
            return null;
        }

        if ($existing = Employee::where('email', $applicant->email)->first()) {
            return $existing;
        }

        $vacancyTitle = $applicant->vacancy?->title;
        $position = $vacancyTitle
            ? Position::whereRaw('LOWER(title) = ?', [mb_strtolower($vacancyTitle)])->first()
            : null;
        $position ??= Position::where('status', 'Aktif')->orderBy('id')->first();
        if (! $position) {
            return null;
        }

        return DB::transaction(function () use ($letter, $applicant, $position) {
            // Data yang sudah diisi pelamar di portal karier ikut diambil.
            $profile = $applicant->applicant_account_id
                ? ApplicantAccount::find($applicant->applicant_account_id)?->profile
                : null;

            $user = User::where('email', $applicant->email)->first();
            if (! $user) {
                $user = new User([
                    'name' => $applicant->name,
                    'email' => $applicant->email,
                    'password' => Str::random(20),
                ]);
                $user->forceFill(['role' => 'karyawan'])->save();
            }

            $joinDate = $letter->join_date?->format('Y-m-d') ?? now()->toDateString();
            $prefix = date('Ym', strtotime($joinDate));
            $last = Employee::where('code', 'like', $prefix.'%')->pluck('code')->map(fn ($c) => (int) substr($c, 6))->max() ?? 0;

            $months = $this->contractMonths($letter->contract_type) ?? 3;
            $contractEnd = date('Y-m-d', strtotime($joinDate.' +'.$months.' months'));

            $employee = Employee::create([
                'code' => $prefix.sprintf('%03d', $last + 1),
                'user_id' => $user->id,
                'position_id' => $position->id,
                'name' => $applicant->name,
                'email' => $applicant->email,
                'phone' => $applicant->phone,
                'join_date' => $joinDate,
                'employment_type' => 'Kontrak',
                'contract_end' => $contractEnd,
                'work_location' => $letter->work_location,
                'status' => 'Aktif',
                'base_salary' => (int) $letter->salary,
                'birth_date' => $profile?->dob,
                'education' => $profile?->edu,
                'major' => $profile?->major,
                'note' => 'Karyawan baru dari offering letter '.$letter->number.'. Lengkapi data lewat Detail > Lengkapi Data.',
            ]);

            EmployeeContract::create([
                'employee_id' => $employee->id,
                'number' => 'KTR/'.$letter->number,
                'employment_type' => 'Kontrak',
                'start_date' => $joinDate,
                'end_date' => $contractEnd,
            ]);

            // Riwayat kerja otomatis karyawan baru.
            $employee->load('position.department');
            EmployeeHistory::create([
                'employee_id' => $employee->id,
                'date' => $joinDate,
                'type' => 'Penempatan',
                'position_name' => $employee->position?->title ?? '-',
                'department_name' => $employee->position?->department?->name ?? '-',
                'note' => 'Karyawan baru dari offering letter '.$letter->number,
            ]);

            // Dokumen pelamar (CV, surat lamaran, ijazah, dst) otomatis masuk ke Dokumen Karyawan.
            $this->copyApplicantDocuments($applicant, $employee);

            return $employee;
        });
    }

    // Salin dokumen lamaran + dokumen profil pelamar ke dokumen karyawan.
    private function copyApplicantDocuments(RecruitmentApplicant $applicant, Employee $employee): void
    {
        $sources = ApplicantDocument::where('applicant_id', $applicant->id)
            ->get(['type', 'original_name', 'path'])
            ->all();
        if ($applicant->applicant_account_id) {
            $sources = array_merge($sources, ApplicantProfileDocument::where('applicant_account_id', $applicant->applicant_account_id)
                ->get(['type', 'original_name', 'path'])
                ->all());
        }

        $disk = Storage::disk('local');
        foreach ($sources as $doc) {
            $path = $doc['path'];
            if (! $path || ! $disk->exists($path)) {
                continue;
            }
            $ext = pathinfo($path, PATHINFO_EXTENSION);
            $target = 'employee-documents/'.$employee->id.'/'.Str::random(20).($ext ? '.'.$ext : '');
            $disk->copy($path, $target);
            EmployeeDocument::create([
                'employee_id' => $employee->id,
                'type' => mb_strtoupper(mb_substr($doc['type'] ?: 'DOKUMEN', 0, 100)),
                'number' => $doc['original_name'] ? mb_substr($doc['original_name'], 0, 100) : null,
                'path' => $target,
                'status' => 'Menunggu',
            ]);
        }
    }

    private function contractMonths(?string $contractType): ?int
    {
        if (! preg_match('/(\d+)\s*(bulan|tahun)/i', (string) $contractType, $m)) {
            return null;
        }

        return strtolower($m[2]) === 'tahun' ? ((int) $m[1]) * 12 : (int) $m[1];
    }

    // Data offering untuk halaman lacak status /karir (tanpa data internal).
    public function publicOffering(?OfferingLetter $letter): ?array
    {
        return $letter?->toPublic();
    }

    private function validated(Request $request): array
    {
        // Hanya data yang wajib diisi manual yang divalidasi; sisanya digenerate.
        return $request->validate([
            'applicant_id' => ['required', 'integer', 'exists:recruitment_applicants,id'],
            'letter_date' => ['nullable', 'date'],
            'position_title' => ['nullable', 'string', 'max:150'],
            'join_date' => ['required', 'date'],
            'salary' => ['required', 'integer', 'min:0'],
            'allowance' => ['nullable', 'string', 'max:255'],
            'contract_type' => ['nullable', 'string', 'max:100'],
            'work_location' => ['nullable', 'string', 'max:150'],
            'work_time' => ['nullable', 'string', 'max:100'],
            'valid_until' => ['nullable', 'date'],
        ]);
    }

    private function payload(array $data, RecruitmentApplicant $applicant): array
    {
        // Nilai yang tidak diisi manual digenerate otomatis.
        $letterDate = $data['letter_date'] ?? now()->toDateString();

        return [
            'applicant_id' => $applicant->id,
            'letter_date' => $letterDate,
            'position_title' => $data['position_title'] ?? $applicant->vacancy?->title ?? 'Karyawan',
            'join_date' => $data['join_date'],
            'salary' => $data['salary'],
            'allowance' => $data['allowance'] ?? 'BPJS Ketenagakerjaan',
            'contract_type' => $data['contract_type'] ?? '3 Bulan',
            'work_location' => $data['work_location'] ?? 'WFA (Work From Anywhere)',
            'work_time' => $data['work_time'] ?? 'Full Time',
            'valid_until' => $data['valid_until'] ?? date('Y-m-d', strtotime($letterDate.' +2 days')),
        ];
    }

    // Nomor surat: urut/HRD-TYP/OL/BULAN-ROMAN/Tahun (contoh 1/HRD-TYP/OL/XII/2026).
    private function nextNumber(): string
    {
        $year = now()->year;
        $month = now()->month;
        $suffix = '/HC-TB/OL/'.self::ROMAN[$month - 1].'/'.$year;
        $count = OfferingLetter::where('number', 'like', '%'.$suffix)->count() + 1;

        return $count.$suffix;
    }

    private function toHcm(OfferingLetter $o): array
    {
        return [
            'id' => $o->id,
            'number' => $o->number,
            'applicant' => $o->applicant ? [
                'id' => $o->applicant->id,
                'code' => $o->applicant->code,
                'name' => $o->applicant->name,
                'email' => $o->applicant->email,
                'phone' => $o->applicant->phone,
                'stage' => $o->applicant->stage,
            ] : null,
            'vacancy_title' => $o->applicant?->vacancy?->title,
            'position_title' => $o->position_title,
            'letter_date' => $o->letter_date?->format('Y-m-d'),
            'join_date' => $o->join_date?->format('Y-m-d'),
            'salary' => (int) $o->salary,
            'allowance' => $o->allowance,
            'contract_type' => $o->contract_type,
            'work_location' => $o->work_location,
            'work_time' => $o->work_time,
            'valid_until' => $o->valid_until?->format('Y-m-d'),
            'status' => $o->status,
            'rejection_reason' => $o->rejection_reason,
            'responded_at' => $o->responded_at?->toIso8601String(),
            'document_url' => '/api/offering-letters/'.$o->id.'/document',
            'has_signature' => (bool) $o->signature_path,
            'signed_at' => $o->signed_at?->toIso8601String(),
        ];
    }

    // Angka -> kata dalam Bahasa Indonesia (untuk "(Terbilang ...)").
    private function terbilang(int $n): string
    {
        $n = abs($n);
        if ($n === 0) {
            return 'nol';
        }

        $words = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];

        $spell = function (int $x) use (&$spell, $words): string {
            if ($x < 12) {
                return $words[$x];
            }
            if ($x < 20) {
                return $spell($x - 10).' belas';
            }
            if ($x < 100) {
                return $spell(intdiv($x, 10)).' puluh '.$spell($x % 10);
            }
            if ($x < 200) {
                return 'seratus '.$spell($x - 100);
            }
            if ($x < 1000) {
                return $spell(intdiv($x, 100)).' ratus '.$spell($x % 100);
            }
            if ($x < 2000) {
                return 'seribu '.$spell($x - 1000);
            }
            if ($x < 1000000) {
                return $spell(intdiv($x, 1000)).' ribu '.$spell($x % 1000);
            }
            if ($x < 1000000000) {
                return $spell(intdiv($x, 1000000)).' juta '.$spell($x % 1000000);
            }

            return $spell(intdiv($x, 1000000000)).' miliar '.$spell($x % 1000000000);
        };

        return trim(preg_replace('/\s+/', ' ', $spell($n))).' rupiah';
    }

}
