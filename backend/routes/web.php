<?php

use App\Http\Controllers\PaklaringController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->file(public_path('app.html'));
});

Route::get('/paklarings/{paklaring}/document', [PaklaringController::class, 'document'])
    ->middleware(['auth', 'active.user', 'role:admin,hrd'])
    ->name('paklarings.document');

Route::get('/{path}', function () {
    return response()->file(public_path('app.html'));
})->where('path', '^(?!api(?:/|$)|sanctum(?:/|$)).*');
