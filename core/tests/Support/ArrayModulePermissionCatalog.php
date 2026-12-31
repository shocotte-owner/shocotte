<?php

declare(strict_types=1);

namespace Tests\Support;

use App\Contracts\ModulePermissionCatalog;
use App\Domain\Authorization\Dto\PermissionCatalogEntry;

/**
 * テスト用の固定権限カタログ
 */
final readonly class ArrayModulePermissionCatalog implements ModulePermissionCatalog
{
    /**
     * @param  list<PermissionCatalogEntry> $entries 定義
     */
    public function __construct(
        private array $entries,
    ) {}

    /**
     * 固定の権限定義一覧
     *
     * @return list<PermissionCatalogEntry>
     */
    public function entries(): array
    {
        return $this->entries;
    }
}
