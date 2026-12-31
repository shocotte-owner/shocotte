<?php

declare(strict_types=1);

use App\Providers\AppServiceProvider;
use App\Providers\AuthorizationServiceProvider;
use App\Providers\McpOAuthServiceProvider;
use App\Providers\ModulesServiceProvider;

return [
    AppServiceProvider::class,
    AuthorizationServiceProvider::class,
    McpOAuthServiceProvider::class,
    // 有効モジュール（modules 表 × ディスク）の ServiceProvider を自動登録する
    ModulesServiceProvider::class,
];
