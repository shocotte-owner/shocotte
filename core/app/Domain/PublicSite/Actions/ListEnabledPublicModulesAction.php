<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Actions;

use App\Domain\PublicSite\Services\PublicModuleService;

/**
 * 公開する有効モジュール一覧
 */
final readonly class ListEnabledPublicModulesAction
{
    /**
     * @param PublicModuleService $service モジュール一覧
     */
    public function __construct(private PublicModuleService $service) {}

    /**
     * @return list<string>
     */
    public function execute(): array
    {
        return $this->service->listEnabled();
    }
}
