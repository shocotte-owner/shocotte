<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Dto;

/**
 * 権限カタログ 1 件（本体 Ability またはモジュール定義）
 */
final readonly class PermissionCatalogEntry
{
    /**
     * @param  string      $slug        権限 slug
     * @param  string|null $parentSlug  親 slug（親自身は null）
     * @param  string|null $name        表示名（モジュール行用。Ability はシードが lang から埋める）
     * @param  string|null $description 説明（モジュール行用）
     */
    public function __construct(
        public string $slug,
        public ?string $parentSlug = null,
        public ?string $name = null,
        public ?string $description = null,
    ) {}
}
