<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\AccessRoleController;
use App\Http\Controllers\AttendanceController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\EmployeeDraftController;
use App\Http\Controllers\EmployeeRecordController;
use App\Http\Controllers\OrganizationController;
use App\Models\AuditLog;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

// Link berbagi dokumen (WhatsApp) memakai signed URL berbatas waktu, tanpa login.
Route::get('/documents/{document}/share', [EmployeeRecordController::class, 'view'])
    ->middleware('signed')->name('documents.share');

Route::middleware(['auth:sanctum', 'active.user', 'page.permission'])->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/contract-reminders', [\App\Http\Controllers\ContractReminderController::class, 'index']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/attendance', [AttendanceController::class, 'index']);
    Route::get('/attendance/annual', [AttendanceController::class, 'annualReport']);
    Route::post('/location-requests', [AttendanceController::class, 'storeLocationRequest']);
    Route::post('/attendance/clock', [AttendanceController::class, 'clock']);
    Route::post('/corrections', [AttendanceController::class, 'storeCorrection']);
    Route::put('/corrections/{correction}', [AttendanceController::class, 'decide']);

    // Draft form + import spreadsheet. Harus sebelum /employees/{employee} agar tidak tertangkap binding.
    Route::middleware('role:admin,hrd')->group(function () {
        Route::get('/employees/draft', [EmployeeDraftController::class, 'show']);
        Route::put('/employees/draft', [EmployeeDraftController::class, 'store']);
        Route::delete('/employees/draft', [EmployeeDraftController::class, 'destroy']);
        Route::post('/employees/import', [EmployeeController::class, 'import']);
        Route::get('/employees/import-template', [EmployeeController::class, 'importTemplate']);
    });

    Route::middleware('role:admin,hrd,finance,manajemen')->group(function () {
        Route::get('/employees', [EmployeeController::class, 'index']);
        Route::get('/employees/{employee}', [EmployeeController::class, 'show']);
        Route::get('/employees/{employee}/profile-photo', [EmployeeController::class, 'profilePhoto']);
        Route::get('/organization', [OrganizationController::class, 'index']);
    });

    Route::middleware('role:admin,hrd')->group(function () {
        Route::get('/access-roles', [AccessRoleController::class, 'index']);
        Route::post('/access-roles', [AccessRoleController::class, 'store']);
        Route::put('/access-roles/{accessRole}', [AccessRoleController::class, 'update']);
        Route::delete('/access-roles/{accessRole}', [AccessRoleController::class, 'destroy']);
        Route::get('/accounts', [AccountController::class, 'index']);
        Route::post('/accounts', [AccountController::class, 'store']);
        Route::put('/accounts/{user}', [AccountController::class, 'update']);
        Route::post('/accounts/{user}/disable', [AccountController::class, 'disable']);
        Route::post('/accounts/{user}/activate', [AccountController::class, 'activate']);
    });

    Route::middleware('role:admin,hrd')->group(function () {
        Route::get('/records', [EmployeeRecordController::class, 'index']);
        Route::post('/documents', [EmployeeRecordController::class, 'storeDocument']);
            Route::get('/documents/{document}/download', [EmployeeRecordController::class, 'download']);
            Route::get('/documents/{document}/view', [EmployeeRecordController::class, 'view']);
        Route::put('/documents/{document}', [EmployeeRecordController::class, 'documentStatus']);
        Route::delete('/documents/{document}', [EmployeeRecordController::class, 'destroyDocument']);
        Route::post('/contracts', [EmployeeRecordController::class, 'storeContract']);
        Route::post('/histories', [EmployeeRecordController::class, 'storeHistory']);
        Route::post('/processes', [EmployeeRecordController::class, 'storeProcess']);
        Route::put('/processes/{process}', [EmployeeRecordController::class, 'updateProcess']);
        Route::put('/processes/{process}/date', [EmployeeRecordController::class, 'rescheduleProcess']);
        Route::delete('/processes/{process}', [EmployeeRecordController::class, 'cancelProcess']);
        Route::put('/attendance/payroll-inputs', [AttendanceController::class, 'savePayrollInput']);
        Route::delete('/attendances/{attendance}', [AttendanceController::class, 'deleteAttendance']);
        Route::delete('/corrections/{correction}', [AttendanceController::class, 'deleteCorrection']);
        Route::post('/shifts', [AttendanceController::class, 'saveShift']);
        Route::put('/shifts/{shift}', [AttendanceController::class, 'saveShift']);
        Route::put('/location-requests/{locationRequest}', [AttendanceController::class, 'decideLocationRequest']);
        Route::post('/locations', [AttendanceController::class, 'saveLocation']);
        Route::put('/locations/{location}', [AttendanceController::class, 'saveLocation']);
        Route::delete('/locations/{location}', [AttendanceController::class, 'deleteLocation']);
        Route::post('/shift-assign', [AttendanceController::class, 'assignShift']);
        Route::get('/audit-logs', fn () => AuditLog::with('user:id,name')->latest('id')->limit(200)->get());
        Route::get('/positions', [EmployeeController::class, 'positions']);
        Route::post('/positions/resolve', [EmployeeController::class, 'resolvePosition']);
        Route::post('/employees', [EmployeeController::class, 'store']);
        Route::put('/employees/{employee}', [EmployeeController::class, 'update']);
        Route::put('/employees/{employee}/ptkp', [EmployeeController::class, 'updatePtkp']);
        Route::post('/employees/{employee}/profile-photo', [EmployeeController::class, 'uploadProfilePhoto']);
        Route::post('/employees/{employee}/deactivate', [EmployeeController::class, 'deactivate']);
        Route::post('/departments', [OrganizationController::class, 'saveDepartment']);
        Route::put('/departments/{department}', [OrganizationController::class, 'saveDepartment']);
        Route::post('/positions', [OrganizationController::class, 'savePosition']);
        Route::put('/positions/{position}', [OrganizationController::class, 'savePosition']);
        Route::put('/positions/{position}/jobdesc', [OrganizationController::class, 'saveJobDescription']);
        Route::put('/approval-flows/{flow}', [OrganizationController::class, 'saveApprovalFlow']);
    });
});
require __DIR__.'/api_leave.php';
require __DIR__.'/api_timesheet.php';
require __DIR__.'/api_salary.php';
require __DIR__.'/api_payroll_settings.php';
require __DIR__.'/api_hradmin.php';
require __DIR__.'/api_broadcast_mail.php';

require __DIR__.'/api_workforce.php';
require __DIR__.'/api_recruitment.php';

require __DIR__.'/api_hcm07.php';
