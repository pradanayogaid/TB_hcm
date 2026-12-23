<?php

namespace App\Http\Controllers;

use App\Models\ApplicantAccount;
use App\Models\Employee;
use App\Models\Paklaring;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

// Paklaring: dibuat HRD dari data karyawan, dikirim manual ke portal /karir karyawan.
class PaklaringController extends Controller
{
    private const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

    public function index()
    {
        return [
            'paklarings' => Paklaring::with('employee.position.department')->latest('id')->get()
                ->map(fn (Paklaring $p) => $this->toHcm($p)),
        ];
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'employee_id' => ['required', 'exists:employees,id'],
            'issue_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date'],
            'masa_kerja' => ['nullable', 'string', 'max:100'],
        ]);

        $employee = Employee::with('position.department')->findOrFail($data['employee_id']);
        $issueDate = $data['issue_date'] ?? now()->toDateString();
        $endDate = $data['end_date'] ?? now()->toDateString();
        $masaKerja = trim((string) ($data['masa_kerja'] ?? ''));
        if ($masaKerja === '') {
            $masaKerja = $this->masaKerja($employee->join_date, $endDate);
        }

        $letter = Paklaring::create([
            'employee_id' => $employee->id,
            'number' => $this->nextNumber(),
            'issue_date' => $issueDate,
            'end_date' => $endDate,
            'masa_kerja' => $masaKerja,
            'status' => 'Draft',
            'created_by' => $request->user()->id,
        ]);

        return response()->json($this->toHcm($letter->load('employee.position.department')), 201);
    }

    public function send(Request $request, Paklaring $paklaring)
    {
        $data = $request->validate(['recipient_email' => ['nullable', 'email', 'max:255']]);
        $paklaring->load('employee');
        $paklaring->update([
            'status' => 'Terkirim',
            'sent_at' => now(),
            'recipient_email' => $data['recipient_email'] ?? $paklaring->employee?->email,
        ]);

        return response()->json($this->toHcm($paklaring->load('employee.position.department')));
    }

    public function destroy(Paklaring $paklaring)
    {
        $paklaring->delete();

        return response()->noContent();
    }

    public function document(Paklaring $paklaring)
    {
        return $this->renderDocument($paklaring);
    }

    // Daftar paklaring untuk akun /karir (dicocokkan lewat email karyawan).
    public function accountIndex(Request $request)
    {
        $account = $request->user();
        $rows = Paklaring::with('employee.position.department')
            ->where('status', 'Terkirim')
            ->where(function ($q) use ($account) {
                $email = mb_strtolower((string) $account->email);
                $q->whereRaw('LOWER(recipient_email) = ?', [$email])
                    ->orWhere(function ($q2) use ($email) {
                        $q2->whereNull('recipient_email')
                            ->whereHas('employee', fn ($e) => $e->whereRaw('LOWER(email) = ?', [$email]));
                    });
            })
            ->latest('id')
            ->get();

        return ['paklarings' => $rows->map(function (Paklaring $p) {
            $hcm = $this->toHcm($p);

            return [
                'id' => $hcm['id'],
                'number' => $hcm['number'],
                'issue_date' => $hcm['issue_date'],
                'end_date' => $hcm['end_date'],
                'masa_kerja' => $hcm['masa_kerja'],
                'status' => $hcm['status'],
                'sent_at' => $hcm['sent_at'],
                'position' => $hcm['employee']['position'] ?? null,
                'document_url' => '/applications/paklaring-document?paklaring_id='.$p->id,
            ];
        })];
    }

    public function accountDocument(Request $request)
    {
        $data = $request->validate(['paklaring_id' => ['required', 'integer']]);
        $paklaring = Paklaring::with('employee')->findOrFail($data['paklaring_id']);
        $email = mb_strtolower((string) $request->user()->email);
        $allowed = ($paklaring->recipient_email && mb_strtolower($paklaring->recipient_email) === $email)
            || ($paklaring->employee && mb_strtolower((string) $paklaring->employee->email) === $email);
        abort_unless($allowed && $paklaring->status === 'Terkirim', 403, 'Paklaring ini bukan milik akun kamu.');

        return $this->renderDocument($paklaring);
    }

    private function renderDocument(Paklaring $paklaring)
    {
        $paklaring->load('employee.position.department');

        return view('paklaring', ['letter' => $paklaring, 'employee' => $paklaring->employee]);
    }

    private function toHcm(Paklaring $p): array
    {
        $e = $p->employee;

        return [
            'id' => $p->id,
            'number' => $p->number,
            'employee' => $e ? [
                'id' => $e->id,
                'code' => $e->code,
                'name' => $e->name,
                'email' => $e->email,
                'phone' => $e->phone,
                'position' => $e->position?->title,
                'department' => $e->position?->department?->name,
            ] : null,
            'issue_date' => $p->issue_date?->format('Y-m-d'),
            'end_date' => $p->end_date?->format('Y-m-d'),
            'masa_kerja' => $p->masa_kerja,
            'recipient_email' => $p->recipient_email,
            'status' => $p->status,
            'sent_at' => $p->sent_at?->toIso8601String(),
            'document_url' => '/api/paklarings/'.$p->id.'/document',
        ];
    }

    private function nextNumber(): string
    {
        $year = (int) date('Y');
        $n = Paklaring::where('number', 'like', '%/SKPK/HRD/%/'.$year)->count() + 1;

        return sprintf('%03d', $n).'/SKPK/HRD/'.self::ROMAN[(int) date('n') - 1].'/'.$year;
    }

    // Masa kerja otomatis, contoh '1 September 2026 s.d. 1 Desember 2026'.
    private function masaKerja(?string $joinDate, string $until): string
    {
        if (! $joinDate) {
            return '-';
        }

        return $this->tanggalIndo(substr((string) $joinDate, 0, 10)).' s.d. '.$this->tanggalIndo($until);
    }

    private function tanggalIndo(string $date): string
    {
        $bulan = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
        $ts = strtotime($date);

        return $ts ? ((int) date('j', $ts)).' '.$bulan[(int) date('n', $ts)].' '.date('Y', $ts) : $date;
    }
}
