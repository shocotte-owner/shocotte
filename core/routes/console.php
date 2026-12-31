<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment('Shocotte headless core');
})->purpose('Display an inspiring quote');

Schedule::command('shocotte:admin-two-factor-prune')->hourly();
