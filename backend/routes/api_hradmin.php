<?php

use App\Http\Controllers\HrAdminController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth:sanctum', 'active.user', 'page.permission'])->group(function () {
    // semua pengguna: pengumuman terbit, kebijakan aktif, dan catatan disiplin MILIK SENDIRI
    Route::get('/hr-admin', [HrAdminController::class, 'index']);

    Route::middleware('role:admin,hrd')->group(function () {
        Route::post('/announcements', [HrAdminController::class, 'saveAnnouncement']);
        Route::put('/announcements/{announcement}', [HrAdminController::class, 'saveAnnouncement']);
        Route::post('/policies', [HrAdminController::class, 'savePolicy']);
        Route::put('/policies/{policy}', [HrAdminController::class, 'savePolicy']);
        Route::post('/warnings', [HrAdminController::class, 'storeWarning']);
        Route::put('/warnings/{warning}/revoke', [HrAdminController::class, 'revokeWarning']);
        Route::post('/discipline-records', [HrAdminController::class, 'storeRecord']);
    });
});
