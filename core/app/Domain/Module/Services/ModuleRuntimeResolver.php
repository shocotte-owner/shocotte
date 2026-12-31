<?php

declare(strict_types=1);

namespace App\Domain\Module\Services;

/**
 * インストール済み × 有効のモジュールキーを解決する
 */
final class ModuleRuntimeResolver
{
    /**
     * @param InstalledModuleDiscovery $installedDiscovery ディスク上のモジュール探索
     * @param ModuleEnabledReadService $enabledRead        DB 上の有効キー読取
     */
    public function __construct(
        private InstalledModuleDiscovery $installedDiscovery,
        private ModuleEnabledReadService $enabledRead,
    ) {}

    /**
     * ランタイムで有効なモジュールキー一覧
     *
     * @return list<string>
     */
    public function enabledModuleKeys(): array
    {
        return $this->installedDiscovery->filterKeys($this->enabledRead->listEnabledKeys());
    }
}
