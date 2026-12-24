<?php

namespace App\Http\Controllers;

use App\Models\EmployeeFormDraft;
use Illuminate\Http\Request;

class EmployeeDraftController extends Controller
{
    // Progres form Tambah Karyawan milik user yang sedang login (satu draft per user).
    public function show(Request $request)
    {
        $draft = EmployeeFormDraft::where('user_id', $request->user()->id)->first();

        return response()->json([
            'payload' => $draft?->payload,
            'updated_at' => $draft?->updated_at?->toIso8601String(),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'payload' => ['required', 'array'],
        ]);

        // Password tidak pernah disimpan sebagai draft.
        unset($data['payload']['password']);

        $draft = EmployeeFormDraft::updateOrCreate(
            ['user_id' => $request->user()->id],
            ['payload' => $data['payload']]
        );

        return response()->json([
            'payload' => $draft->payload,
            'updated_at' => $draft->updated_at?->toIso8601String(),
        ]);
    }

    public function destroy(Request $request)
    {
        EmployeeFormDraft::where('user_id', $request->user()->id)->delete();

        return response()->noContent();
    }
}
