<?php

declare(strict_types=1);

namespace App\Domain\Module\Actions;

use App\Domain\Module\Dto\AdminModuleEntry;
use App\Domain\Module\Services\ModuleListReadService;

/**
 * 管理向けモジュール一覧
 */
final readonly class ListAdminModulesAction
{
    /**
     * @param ModuleListReadService $readService 一覧読取
     */
    public function __construct(private ModuleListReadService $readService) {}

    /**
     * @return list<AdminModuleEntry>
     */
    public function execute(): array
    {
        return $this->readService->listAll();
    }
}
