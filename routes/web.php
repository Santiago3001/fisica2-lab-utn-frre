<?php

use App\Http\Controllers\GrupoController;
use App\Http\Controllers\VisitaController;
use Illuminate\Support\Facades\Route;

Route::get('/', fn () => view('app'));
Route::get('/api/estadisticas/visitas', [VisitaController::class, 'show'])->middleware('throttle:6000,1');
Route::post('/api/estadisticas/visitas', [VisitaController::class, 'store'])->middleware('throttle:60,1');
Route::post('/api/grupos', [GrupoController::class, 'create'])->middleware('throttle:300,1');
Route::get('/api/grupos/{codigo}', [GrupoController::class, 'show'])->middleware('throttle:6000,1');
Route::patch('/api/grupos/{codigo}', [GrupoController::class, 'patch'])->middleware('throttle:6000,1');
