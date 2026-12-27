<?php

use App\Http\Controllers\PaklaringController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json(['service' => 'TekBer HCM API', 'status' => 'ok']);
});

Route::get('/paklarings/{paklaring}/document', [PaklaringController::class, 'document'])
    ->middleware(['auth', 'active.user', 'role:admin,hrd'])
    ->name('paklarings.document');
