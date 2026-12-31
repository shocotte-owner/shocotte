<?php

declare(strict_types=1);

namespace App\Domain\Module\Services;

use App\Domain\Module\Exceptions\InvalidModuleArchive;
use App\Support\ModuleKey;
use Illuminate\Support\ServiceProvider;

/**
 * 単一モジュールの ServiceProvider をリクエスト内で登録する
 */
final class ModuleProviderBootstrapService
{
    /**
     * @param string $key モジュールキー
     *
     * @throws InvalidModuleArchive Provider が無い場合
     */
    public function register(string $key): void
    {
        ModuleKey::assertValid($key);

        $provider = ModuleKey::serviceProviderClass($key);
        if (! is_subclass_of($provider, ServiceProvider::class)) {
            throw new InvalidModuleArchive([
                'key' => ['Module ServiceProvider is not available on disk.'],
            ]);
        }

        app()->register($provider);
    }
}
