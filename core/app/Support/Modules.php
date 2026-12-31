<?php

declare(strict_types=1);

namespace App\Support;

use App\Contracts\ModuleEnablement;
use App\Domain\Module\Services\InstalledModuleDiscovery;
use App\Domain\Module\Services\ModuleRuntimeResolver;

/**
 * 有効モジュールの解決
 *
 * インストール済み（ディスク）× DB `modules` 表（`installed` かつ `enabled`）
 */
final readonly class Modules implements ModuleEnablement
{
    /**
     * @param ModuleRuntimeResolver    $resolver           有効キー解決
     * @param InstalledModuleDiscovery $installedDiscovery ディスク上のモジュール探索
     */
    public function __construct(
        private ModuleRuntimeResolver $resolver,
        private InstalledModuleDiscovery $installedDiscovery,
    ) {}

    /**
     * 有効なモジュール名の一覧
     *
     * @return list<string>
     */
    public function all(): array
    {
        return $this->resolver->enabledModuleKeys();
    }

    /**
     * ディスク上にインストール済みのモジュールキー一覧
     *
     * @return list<string>
     */
    public function installed(): array
    {
        return $this->installedDiscovery->listKeys();
    }

    /**
     * 指定モジュールが有効か（例: rbac / ec）
     *
     * @param string $module モジュール名
     */
    public function enabled(string $module): bool
    {
        return in_array($module, $this->all(), true);
    }
}
