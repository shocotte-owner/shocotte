<?php

declare(strict_types=1);

namespace App\Providers;

use App\Contracts\ModuleEnablement;
use App\Domain\Authorization\Services\PermissionCatalogComposer;
use App\Support\ModuleRegistry;
use App\Support\Modules;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

/**
 * 有効モジュールのサービスプロバイダを自動登録する
 *
 * 有効リストは App\Support\Modules（`modules` 表 × ディスク）が解決する
 */
class ModulesServiceProvider extends ServiceProvider
{
    /**
     * サービス登録
     */
    public function register(): void
    {
        $this->app->singleton(ModuleRegistry::class);
        $this->app->singleton(Modules::class);
        $this->app->singleton(ModuleEnablement::class, Modules::class);
        $this->app->singleton(PermissionCatalogComposer::class);
    }

    /**
     * 有効モジュールの Provider を登録（DB 解決は boot 段階で行う）
     *
     * @param Modules $modules 有効モジュール解決
     */
    public function boot(Modules $modules): void
    {
        foreach ($modules->all() as $module) {
            if (preg_match('/\A[a-z][a-z0-9-]*\z/', $module) !== 1) {
                continue;
            }

            $moduleName = Str::studly($module);
            $provider = "App\\Modules\\{$moduleName}\\{$moduleName}ServiceProvider";

            if (! is_subclass_of($provider, ServiceProvider::class)) {
                continue;
            }

            $this->app->register($provider);
        }
    }
}
