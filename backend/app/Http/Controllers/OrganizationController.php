<?php

namespace App\Http\Controllers;

use App\Models\ApprovalFlow;
use App\Models\Department;
use App\Models\Division;
use App\Models\Position;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class OrganizationController extends Controller
{
    public function index()
    {
        // karyawan Nonaktif tidak ikut dihitung
        $active = ['employees' => fn ($q) => $q->where('employees.status', '!=', 'Nonaktif')];

        return [
            'divisions' => Division::orderBy('name')->get(),
            'departments' => Department::with('division', 'head:id,name')->withCount($active)->orderBy('name')->get(),
            'positions' => Position::with('department:id,name')->withCount($active)->orderBy('title')->get(),
            'approvals' => ApprovalFlow::orderBy('id')->get(),
        ];
    }

    public function saveDepartment(Request $request, ?Department $department = null)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255', Rule::unique('departments')->ignore($department)],
            'division' => ['required', 'string', 'max:255'],
            'head_id' => ['nullable', 'integer', 'exists:employees,id'],
            'location' => ['nullable', 'string', 'max:255'],
            'status' => ['required', Rule::in(['Aktif', 'Nonaktif'])],
        ], ['name.unique' => 'Nama departemen sudah ada.']);

        // divisi baru otomatis dibuat kalau belum ada
        $data['division_id'] = Division::firstOrCreate(['name' => trim($data['division'])])->id;
        unset($data['division']);

        $department ??= new Department;
        $department->fill($data)->save();

        return $department;
    }

    public function savePosition(Request $request, ?Position $position = null)
    {
        $data = $request->validate([
            'department_id' => ['required', 'integer', 'exists:departments,id'],
            'title' => ['required', 'string', 'max:255', Rule::unique('positions')
                ->where('department_id', $request->input('department_id'))
                ->ignore($position)],
            'level' => ['required', 'string', 'max:30'],
            'status' => ['required', Rule::in(['Aktif', 'Nonaktif'])],
        ], ['title.unique' => 'Jabatan itu sudah ada di departemen ini.']);

        $position ??= new Position;
        $position->fill($data)->save();

        return $position;
    }

    public function saveJobDescription(Request $request, Position $position)
    {
        $position->update($request->validate([
            'job_summary' => ['nullable', 'string', 'max:2000'],
            'qualification' => ['nullable', 'string', 'max:2000'],
        ]));

        return $position;
    }

    public function saveApprovalFlow(Request $request, ApprovalFlow $flow)
    {
        $approver = Rule::in(['Atasan Langsung', 'Project Manager', 'User Departemen', 'HRD', 'Finance', 'Manajemen', 'Direktur']);

        $flow->update($request->validate([
            'level1' => ['required', $approver],
            'level2' => ['nullable', $approver],
            'level3' => ['nullable', Rule::prohibitedIf(! $request->filled('level2') && $request->filled('level3')), $approver],
            'status' => ['required', Rule::in(['Aktif', 'Nonaktif'])],
        ], ['level3.prohibited' => 'Isi Penyetuju 2 sebelum Penyetuju 3.']));

        return $flow;
    }
}
