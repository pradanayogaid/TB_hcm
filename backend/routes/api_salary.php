<?php

use App\Http\Controllers\SalaryAdjustmentController;
use App\Http\Controllers\SalaryController;
use App\Http\Controllers\PayrollBatchController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth:sanctum', 'active.user'])->group(function () {
    // slip: karyawan sendiri (setelah dibayar) atau penyetuju/pengelola
    Route::get('/payroll-items/{item}', [SalaryController::class, 'item']);
    Route::get('/my-payslips', [SalaryController::class, 'myPayslips']);

    // baca data gaji dan penyesuaian: atasan TIDAK termasuk
    Route::middleware('role:admin,hrd,finance,manajemen')->group(function () {
        Route::get('/salary', [SalaryController::class, 'index']);
        Route::get('/payroll-batches', [PayrollBatchController::class, 'index']);
        Route::get('/payroll-batches/{batch}', [PayrollBatchController::class, 'show']);
        Route::put('/payroll-batches/{batch}/decision', [PayrollBatchController::class, 'decide']);
        Route::get('/salary-adjustments', [SalaryAdjustmentController::class, 'index']);
        // keputusan mengikuti alur 'Penggajian' (default HRD > Finance > Manajemen); giliran dicek ApprovalService
        Route::put('/salary-adjustments/{adjustment}/decision', [SalaryAdjustmentController::class, 'decide']);
    });

    Route::middleware('role:admin,hrd')->group(function () {
        Route::post('/salary-components', [SalaryController::class, 'saveComponent']);
        Route::put('/salary-components/{salaryComponent}', [SalaryController::class, 'saveComponent']);
        Route::delete('/salary-components/{salaryComponent}', [SalaryController::class, 'destroyComponent']);
        Route::post('/payroll-periods', [SalaryController::class, 'storePeriod']);
        Route::put('/payroll-periods/{period}', [SalaryController::class, 'updatePeriod']);
        Route::post('/payroll-periods/{period}/calculate', [SalaryController::class, 'calculate']);
        Route::post('/payroll-periods/{period}/batch', [PayrollBatchController::class, 'store']);
        Route::post('/salary-adjustments', [SalaryAdjustmentController::class, 'store']);
        Route::put('/salary-adjustments/{adjustment}/cancel', [SalaryAdjustmentController::class, 'cancel']);
    });

    Route::middleware('role:admin,finance')->group(function () {
        Route::post('/payroll-batches/{batch}/post-mock', [PayrollBatchController::class, 'postMock']);
        Route::post('/payroll-periods/{period}/payments', [SalaryController::class, 'confirmPayments']);
    });
});
