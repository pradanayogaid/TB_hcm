<?php

use App\Http\Controllers\OvertimeController;
use App\Http\Controllers\TimesheetController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/timesheets', [TimesheetController::class, 'index']);
    Route::post('/timesheets', [TimesheetController::class, 'store']);
    Route::get('/timesheets-hcm', [TimesheetController::class, 'hcm']);   // bentuk state HCM (hcm_ts_api.js)
    Route::put('/timesheets/{timesheet}/decision', [TimesheetController::class, 'decide']);
    Route::put('/timesheets/{timesheet}/cancel', [TimesheetController::class, 'cancel']);

    Route::get('/overtimes', [OvertimeController::class, 'index']);
    Route::post('/overtimes', [OvertimeController::class, 'store']);
    Route::put('/overtimes/{overtime}/decision', [OvertimeController::class, 'decide']);
    Route::put('/overtimes/{overtime}/cancel', [OvertimeController::class, 'cancel']);
    Route::get('/overtime-recap', [OvertimeController::class, 'recap'])->middleware('role:admin,hrd,finance,manajemen');
});
