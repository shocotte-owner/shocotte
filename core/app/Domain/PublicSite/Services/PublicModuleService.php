<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Services;

use App\Support\Modules;

/**
 * 公開する有効モジュール一覧
 */
final readonly class PublicModuleService
{
    /**
     * @param Modules $modules 有効モジュール解決
     */
    public function __construct(private Modules $modules) {}

    /**
     * @return list<string>
     */
    public function listEnabled(): array
    {
        return $this->modules->all();
    }
}
