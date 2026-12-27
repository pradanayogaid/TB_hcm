<?php

use App\Http\Controllers\LeaveController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth:sanctum', 'active.user', 'page.permission'])->group(function () {
    Route::get('/leaves', [LeaveController::class, 'index']);
    Route::get('/leaves-hcm', [LeaveController::class, 'hcm']);   // bentuk state HCM (hcm_leave_api.js)
    Route::post('/leaves', [LeaveController::class, 'store']);
    Route::get('/leaves/{leave}/document', [LeaveController::class, 'viewDocument']);
    Route::put('/leaves/{leave}/decision', [LeaveController::class, 'decide']);
    Route::put('/leaves/{leave}/cancel', [LeaveController::class, 'cancel']);

    Route::middleware('role:hrd')->group(function () {
        Route::post('/leave-types', [LeaveController::class, 'saveType']);
        Route::put('/leave-types/{leaveType}', [LeaveController::class, 'saveType']);
    });

    Route::middleware('role:admin,hrd')->group(function () {
        Route::post('/holidays', [LeaveController::class, 'saveHoliday']);
        Route::put('/holidays/{holiday}', [LeaveController::class, 'saveHoliday']);
        Route::delete('/holidays/{holiday}', [LeaveController::class, 'deleteHoliday']);
        Route::put('/leave-balances', [LeaveController::class, 'saveBalance']);
    });
});
