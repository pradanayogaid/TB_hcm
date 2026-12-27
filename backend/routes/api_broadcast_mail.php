<?php

use App\Http\Controllers\BroadcastMailSettingController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth:sanctum', 'active.user', 'role:admin'])->group(function () {
    Route::get('/broadcast-mail-settings', [BroadcastMailSettingController::class, 'show']);
    Route::put('/broadcast-mail-settings', [BroadcastMailSettingController::class, 'update']);
    Route::post('/broadcast-mail-settings/test', [BroadcastMailSettingController::class, 'test']);
});
