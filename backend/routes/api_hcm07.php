<?php

use App\Http\Controllers\OvertimeController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth:sanctum', 'active.user', 'page.permission', 'role:admin,hrd,manajemen'])
    ->get('/overtime/recap', [OvertimeController::class, 'recap']);
