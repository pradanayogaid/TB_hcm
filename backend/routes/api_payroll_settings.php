<?php

use App\Http\Controllers\PayrollSettingController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth:sanctum', 'active.user', 'page.permission', 'role:admin,hrd'])->group(function () {
    Route::get('/payroll-settings', [PayrollSettingController::class, 'index']);
    Route::put('/payroll-settings', [PayrollSettingController::class, 'update']);
    Route::put('/employees/{employee}/bpjs-membership', [PayrollSettingController::class, 'setMember']);
});
