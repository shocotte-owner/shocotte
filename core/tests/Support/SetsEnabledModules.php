<?php

declare(strict_types=1);

namespace Tests\Support;

use App\Models\Module;
use App\Providers\ModulesServiceProvider;
use App\Support\ModuleKey;
use Illuminate\Support\Facades\Artisan;

/**
 * テスト用に modules 表へ有効状態を書き込み、Provider を再登録する
 */
trait SetsEnabledModules
{
    /**
     * @param list<string> $keys 有効にするモジュールキー
     */
    protected function setEnabledModules(array $keys): void
    {
        Module::query()->update(['enabled' => false]);

        foreach ($keys as $key) {
            if (! is_string($key) || preg_match('/\A[a-z][a-z0-9-]*\z/', $key) !== 1) {
                continue;
            }

            Module::query()->updateOrCreate(
                ['key' => $key],
                [
                    'bundled' => false,
                    'installed' => true,
                    'enabled' => true,
                ],
            );
        }
    }

    /**
     * DB 有効化後に ModulesServiceProvider を再走し、必要ならモジュール migration を実行する
     *
     * @param list<string> $keys 有効にするモジュールキー
     */
    protected function bootEnabledModules(array $keys): void
    {
        $this->setEnabledModules($keys);
        $this->app->register(ModulesServiceProvider::class, true);

        foreach ($keys as $key) {
            $this->migrateModuleTables($key);
        }
    }

    /**
     * モジュール内の未適用 migration を実行する
     *
     * @param string $key モジュールキー
     */
    protected function migrateModuleTables(string $key): void
    {
        $path = 'app/Modules/'.ModuleKey::directoryName($key).'/Database/Migrations';
        if (! is_dir(base_path($path))) {
            return;
        }

        Artisan::call('migrate', ['--path' => $path, '--force' => true]);
    }
}
