<?php

declare(strict_types=1);

namespace App\Contracts;

use App\Domain\Authorization\Dto\PermissionCatalogEntry;

/**
 * オプションモジュールが公開する権限カタログ
 *
 * Core はモジュール FQCN を知らない。Provider が ModuleRegistry へ登録する
 */
interface ModulePermissionCatalog
{
    /**
     * 固定の権限定義一覧
     *
     * @return list<PermissionCatalogEntry>
     */
    public function entries(): array;
}
