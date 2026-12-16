<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->file(public_path('app.html'));
});

Route::get('/{path}', function () {
    return response()->file(public_path('app.html'));
})->where('path', '^(?!api(?:/|$)|sanctum(?:/|$)).*');
