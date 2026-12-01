<?php

use App\Models\Grupo;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::call(fn () => Grupo::where('expires_at', '<=', now())->delete())
    ->everyFifteenMinutes()
    ->name('limpiar-sesiones-de-grupo-vencidas')
    ->withoutOverlapping();
