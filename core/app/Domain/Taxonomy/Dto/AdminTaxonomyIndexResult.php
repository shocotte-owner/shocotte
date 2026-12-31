<?php

declare(strict_types=1);

namespace App\Domain\Taxonomy\Dto;

use App\Models\Category;
use App\Models\Tag;
use Illuminate\Support\Collection;

/**
 * 管理タクソノミ一覧（カテゴリ + タグ）
 */
final readonly class AdminTaxonomyIndexResult
{
    /**
     * @param  Collection<int, Category> $categories カテゴリ一覧
     * @param  Collection<int, Tag>      $tags       タグ一覧
     */
    public function __construct(
        public Collection $categories,
        public Collection $tags,
    ) {}
}
