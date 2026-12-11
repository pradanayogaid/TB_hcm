<?php

use App\Http\Controllers\AuthController;
use App\Models\Employee;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::middleware('role:admin,hrd,manajemen')->group(function () {
        Route::get('/employees', fn () => Employee::with('position.department.division')->orderBy('code')->get());
    });
});
