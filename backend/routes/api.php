<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\OrganizationController;
use App\Models\AuditLog;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::middleware('role:admin,hrd,manajemen')->group(function () {
        Route::get('/employees', [EmployeeController::class, 'index']);
        Route::get('/employees/{employee}', [EmployeeController::class, 'show']);
        Route::get('/organization', [OrganizationController::class, 'index']);
    });

    Route::middleware('role:admin')->group(function () {
        Route::get('/accounts', [AccountController::class, 'index']);
        Route::post('/accounts', [AccountController::class, 'store']);
        Route::put('/accounts/{user}', [AccountController::class, 'update']);
        Route::post('/accounts/{user}/disable', [AccountController::class, 'disable']);
    });

    Route::middleware('role:admin,hrd')->group(function () {
        Route::get('/audit-logs', fn () => AuditLog::with('user:id,name')->latest('id')->limit(200)->get());
        Route::get('/positions', [EmployeeController::class, 'positions']);
        Route::post('/employees', [EmployeeController::class, 'store']);
        Route::put('/employees/{employee}', [EmployeeController::class, 'update']);
        Route::post('/departments', [OrganizationController::class, 'saveDepartment']);
        Route::put('/departments/{department}', [OrganizationController::class, 'saveDepartment']);
        Route::post('/positions', [OrganizationController::class, 'savePosition']);
        Route::put('/positions/{position}', [OrganizationController::class, 'savePosition']);
        Route::put('/positions/{position}/jobdesc', [OrganizationController::class, 'saveJobDescription']);
        Route::put('/approval-flows/{flow}', [OrganizationController::class, 'saveApprovalFlow']);
    });
});
