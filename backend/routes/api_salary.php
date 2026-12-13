<?php

use App\Http\Controllers\SalaryController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->group(function () {
    // slip: karyawan sendiri (setelah dibayar) atau penyetuju/pengelola
    Route::get('/payroll-items/{item}', [SalaryController::class, 'item']);
    Route::get('/my-payslips', [SalaryController::class, 'myPayslips']);

    // baca data gaji: atasan TIDAK termasuk
    Route::middleware('role:admin,hrd,finance,manajemen')->group(function () {
        Route::get('/salary', [SalaryController::class, 'index']);
    });

    Route::middleware('role:admin,hrd')->group(function () {
        Route::post('/salary-components', [SalaryController::class, 'saveComponent']);
        Route::put('/salary-components/{salaryComponent}', [SalaryController::class, 'saveComponent']);
        Route::post('/payroll-periods', [SalaryController::class, 'storePeriod']);
        Route::put('/payroll-periods/{period}', [SalaryController::class, 'updatePeriod']);
        Route::post('/payroll-periods/{period}/calculate', [SalaryController::class, 'calculate']);
    });

    Route::middleware('role:admin,finance')->group(function () {
        Route::post('/payroll-periods/{period}/payments', [SalaryController::class, 'confirmPayments']);
    });
});
