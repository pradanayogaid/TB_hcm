<?php

use App\Http\Controllers\HcmPendingSyncController;
use App\Http\Controllers\OvertimeController;
use App\Http\Controllers\TimesheetController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth:sanctum', 'active.user', 'page.permission'])->group(function () {
    Route::get('/timesheets', [TimesheetController::class, 'index']);
    Route::post('/timesheets', [TimesheetController::class, 'store']);
    Route::get('/timesheets-hcm', [TimesheetController::class, 'hcm']);
    Route::put('/timesheets/{timesheet}/decision', [TimesheetController::class, 'decide']);
    Route::put('/timesheets/{timesheet}/cancel', [TimesheetController::class, 'cancel']);

    Route::get('/overtimes', [OvertimeController::class, 'index']);
    Route::get('/overtime-projects', [OvertimeController::class, 'projects']);
    Route::post('/overtimes', [OvertimeController::class, 'store']);
    Route::post('/overtimes/manual', [OvertimeController::class, 'storeManual'])->middleware('role:hrd');
    Route::put('/overtimes/{overtime}/decision', [OvertimeController::class, 'decide']);
    Route::put('/overtimes/{overtime}/cancel', [OvertimeController::class, 'cancel']);
    Route::get('/overtime-recap', [OvertimeController::class, 'recap'])->middleware('role:hrd');

    // Import endpoint is protected by both Sanctum and role authorization.
    Route::post('/hcm-sync/pending', [HcmPendingSyncController::class, 'store'])
        ->middleware('role:admin,hrd');
});
