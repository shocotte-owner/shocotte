<?php

declare(strict_types=1);

namespace App\Domain\Module\Services;

use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

/**
 * ディスク上にインストール済みのオプションモジュールキーを列挙する
 */
final class InstalledModuleDiscovery
{
    /**
     * 規約どおり ServiceProvider が存在するモジュールキー一覧
     *
     * @return list<string>
     */
    public function listKeys(): array
    {
        $keys = [];
        $pattern = app_path('Modules/*');
        $directories = glob($pattern, GLOB_ONLYDIR);

        if ($directories === false) {
            return [];
        }

        foreach ($directories as $directory) {
            $moduleName = basename($directory);
            if (preg_match('/\A[A-Z]/', $moduleName) !== 1) {
                continue;
            }

            $provider = "App\\Modules\\{$moduleName}\\{$moduleName}ServiceProvider";
            if (! is_subclass_of($provider, ServiceProvider::class)) {
                continue;
            }

            $keys[] = Str::kebab($moduleName);
        }

        sort($keys);

        return $keys;
    }

    /**
     * 候補キーのうちインストール済みだけを返す
     *
     * @param  list<string> $candidateKeys モジュールキー候補
     * @return list<string>
     */
    public function filterKeys(array $candidateKeys): array
    {
        $installed = $this->listKeys();
        $filtered = [];

        foreach ($candidateKeys as $key) {
            if (! is_string($key) || preg_match('/\A[a-z][a-z0-9-]*\z/', $key) !== 1) {
                continue;
            }

            if (in_array($key, $installed, true)) {
                $filtered[] = $key;
            }
        }

        return $filtered;
    }
}
