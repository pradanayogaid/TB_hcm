<?php

use App\Http\Controllers\WorkforceController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth:sanctum', 'active.user', 'page.permission'])->group(function () {
    // semua peran login boleh melihat; karyawan/atasan hanya data sendiri + bawahan (diatur di controller)
    Route::get('/workforce', [WorkforceController::class, 'index']);

    // Manajemen dapat mengajukan kebutuhan personel; keputusan tetap admin/HRD.
    Route::middleware('role:admin,hrd,manajemen')->post('/manpower-requests', [WorkforceController::class, 'storeManpower']);

    Route::middleware('role:admin,hrd')->group(function () {
        Route::post('/projects', [WorkforceController::class, 'saveProject']);
        Route::put('/projects/{project}', [WorkforceController::class, 'saveProject']);

        Route::put('/manpower-requests/{manpowerRequest}/decision', [WorkforceController::class, 'decideManpower']);

        Route::post('/assignments', [WorkforceController::class, 'storeAssignment']);
        Route::put('/assignments/{assignment}/finish', [WorkforceController::class, 'finishAssignment']);

        Route::post('/skills', [WorkforceController::class, 'storeSkill']);
        Route::post('/employee-skills', [WorkforceController::class, 'storeEmployeeSkill']);
        Route::put('/employee-skills/{employeeSkill}', [WorkforceController::class, 'updateEmployeeSkill']);

        Route::post('/certificates', [WorkforceController::class, 'saveCertificate']);
        Route::put('/certificates/{certificate}', [WorkforceController::class, 'saveCertificate']);

        Route::post('/trainings', [WorkforceController::class, 'storeTraining']);
    });
});
