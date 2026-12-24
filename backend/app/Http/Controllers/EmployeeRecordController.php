<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\EmployeeContract;
use App\Models\EmployeeDocument;
use App\Models\EmployeeHistory;
use App\Models\EmployeeProcess;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class EmployeeRecordController extends Controller
{
    private const CHECKLIST = [
        'onboarding' => ['Dokumen pribadi lengkap', 'Kontrak ditandatangani', 'Akun & email dibuat', 'Data BPJS, NPWP, rekening', 'Perlengkapan kerja diserahkan'],
        'offboarding' => ['Surat pengakhiran diterima', 'Serah terima pekerjaan', 'Aset dikembalikan', 'Gaji & hak terakhir diselesaikan'],
    ];

    public function index()
    {
        $with = 'employee.position.department';

        return [
            'documents' => EmployeeDocument::with('employee')->latest('id')->get()
                ->makeHidden('path')
                ->map(function (EmployeeDocument $doc) {
                    // Link 7 hari untuk dibagikan (mis. via WhatsApp) tanpa login.
                    $doc->setAttribute('share_url', URL::temporarySignedRoute(
                        'documents.share', now()->addDays(7), ['document' => $doc->id]
                    ));

                    return $doc;
                }),
            'contracts' => EmployeeContract::with('employee')->orderByDesc('start_date')->get(),
            'histories' => EmployeeHistory::with('employee')->orderByDesc('date')->get(),
            'processes' => EmployeeProcess::with($with)->latest('id')->get(),
        ];
    }

    public function storeDocument(Request $request)
    {
        $data = $request->validate([
            'employee_id' => ['required', 'exists:employees,id'],
            'type' => ['required', 'string', 'max:100'],
            'number' => ['nullable', 'string', 'max:100'],
            'file' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:2048'],
        ]);
        unset($data['file']);
        // disk "local" = storage/app/private, tidak bisa diakses publik
        $data['path'] = $request->file('file')->store('employee-documents', 'local');
        EmployeeDocument::create($data);

        return response()->noContent(201);
    }

    public function download(EmployeeDocument $document)
    {
        abort_unless(Storage::disk('local')->exists($document->path), 404, 'File tidak ditemukan.');
        $name = Str::slug($document->type.' '.$document->employee->name).'.'.pathinfo($document->path, PATHINFO_EXTENSION);

        return Storage::disk('local')->download($document->path, $name);
    }

    // Lihat dokumen langsung di browser (PDF/gambar tampil inline).
    public function view(EmployeeDocument $document)
    {
        abort_unless(Storage::disk('local')->exists($document->path), 404, 'File tidak ditemukan.');

        return Storage::disk('local')->response($document->path);
    }

    public function documentStatus(Request $request, EmployeeDocument $document)
    {
        $document->update($request->validate(['status' => ['required', Rule::in(['Menunggu', 'Terverifikasi', 'Perlu Perbarui'])]]));

        return response()->noContent();
    }

    public function destroyDocument(EmployeeDocument $document)
    {
        $document->delete();
        Storage::disk('local')->delete($document->path);

        return response()->noContent();
    }

    public function storeContract(Request $request)
    {
        $data = $request->validate([
            'employee_id' => ['required', 'exists:employees,id'],
            'number' => ['required', 'string', 'max:100', 'unique:employee_contracts'],
            'employment_type' => ['required', Rule::in(['Tetap', 'Kontrak', 'Magang'])],
            'start_date' => ['required', 'date'],
            'end_date' => ['nullable', 'required_unless:employment_type,Tetap', 'date', 'after:start_date'],
        ], ['number.unique' => 'Nomor kontrak sudah dipakai.', 'end_date.required_unless' => 'Tanggal berakhir wajib untuk Kontrak/Magang.']);
        if ($data['employment_type'] === 'Tetap') {
            $data['end_date'] = null;
        }

        DB::transaction(function () use ($data) {
            $contract = EmployeeContract::create($data);
            $employee = $contract->employee;
            // kontrak lama yang baru diinput tidak menimpa data terbaru
            if (! EmployeeContract::where('employee_id', $employee->id)->where('start_date', '>', $data['start_date'])->exists()) {
                $employee->update(['employment_type' => $data['employment_type'], 'contract_end' => $data['end_date']]);
            }
            $this->log($employee, 'Kontrak', 'Kontrak '.$data['number'], $data['start_date']);
        });

        return response()->noContent(201);
    }

    public function storeHistory(Request $request)
    {
        $data = $request->validate([
            'employee_id' => ['required', 'exists:employees,id'],
            'date' => ['required', 'date'],
            'type' => ['required', Rule::in(['Penempatan', 'Promosi', 'Rotasi', 'Mutasi'])],
            'note' => ['nullable', 'string', 'max:500'],
        ]);
        $this->log(Employee::findOrFail($data['employee_id']), $data['type'], $data['note'] ?? null, $data['date']);

        return response()->noContent(201);
    }

    public function storeProcess(Request $request)
    {
        $data = $request->validate([
            'employee_id' => ['required', 'exists:employees,id'],
            'type' => ['required', Rule::in(['onboarding', 'offboarding'])],
            'date' => ['required', 'date'],
            'reason' => ['nullable', 'required_if:type,offboarding', 'string', 'max:255'],
        ]);
        abort_if(
            EmployeeProcess::where('employee_id', $data['employee_id'])->where('type', $data['type'])->where('status', '!=', 'Selesai')->exists(),
            422, 'Proses untuk karyawan ini masih berjalan.'
        );
        $data['checklist'] = array_map(fn ($item) => ['item' => $item, 'done' => false], self::CHECKLIST[$data['type']]);
        EmployeeProcess::create($data);

        return response()->noContent(201);
    }

    public function updateProcess(Request $request, EmployeeProcess $process)
    {
        abort_if($process->status === 'Selesai', 422, 'Proses sudah selesai.');
        $done = $request->validate(['done' => ['present', 'array'], 'done.*' => ['integer']])['done'];
        $list = collect($process->checklist)->map(fn ($c, $i) => ['item' => $c['item'], 'done' => in_array($i, $done)]);
        $count = $list->where('done', true)->count();
        $status = $count === $list->count() ? 'Selesai' : ($count ? 'Proses' : 'Menunggu');
        $employee = $process->employee;
        $finishExit = $status === 'Selesai' && $process->type === 'offboarding';

        if ($finishExit) {
            abort_if($employee->user_id === $request->user()->id, 422, 'Tidak bisa mengakhiri akun sendiri.');
            abort_if($employee->user?->role === 'admin' && $request->user()->role !== 'admin', 403, 'Hanya admin yang boleh.');
            abort_if(now()->toDateString() < substr($process->date, 0, 10), 422, 'Belum sampai tanggal keluar.');
        }

        DB::transaction(function () use ($process, $list, $status, $employee, $finishExit) {
            $process->update(['checklist' => $list->all(), 'status' => $status]);
            if ($finishExit) {
                $employee->update(['status' => 'Nonaktif']);
                // penerimaan yang belum selesai ikut dibatalkan
                EmployeeProcess::where('employee_id', $employee->id)->where('type', 'onboarding')
                    ->where('status', '!=', 'Selesai')->get()->each->delete();
                // matikan login: password diacak dan sesi dihapus
                if ($user = $employee->user) {
                    $user->password = Str::random(40);
                    $user->save();
                    DB::table('sessions')->where('user_id', $user->id)->delete();
                }
                $this->log($employee, 'Keluar', $process->reason, $process->date);
            }
        });

        return response()->noContent();
    }

    public function rescheduleProcess(Request $request, EmployeeProcess $process)
    {
        abort_if($process->status === 'Selesai', 422, 'Proses sudah selesai.');
        $process->update($request->validate(['date' => ['required', 'date']]));

        return response()->noContent();
    }

    public function cancelProcess(EmployeeProcess $process)
    {
        abort_if($process->status === 'Selesai', 422, 'Proses sudah selesai.');
        $process->delete(); // tercatat di audit log

        return response()->noContent();
    }

    private function log(Employee $employee, string $type, ?string $note, string $date): void
    {
        $employee->load('position.department');
        EmployeeHistory::create([
            'employee_id' => $employee->id, 'date' => $date, 'type' => $type, 'note' => $note,
            'position_name' => $employee->position->title, 'department_name' => $employee->position->department->name,
        ]);
    }
}
