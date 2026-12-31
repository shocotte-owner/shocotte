<?php

declare(strict_types=1);

namespace App\Domain\Content\Dto;

use App\Enums\ContentStatus;

/**
 * 管理コンテンツ一覧の共通検索・並び順
 */
final readonly class AdminContentListCriteria
{
    /**
     * @param  string|null        $query  タイトル・slug検索語
     * @param  ContentStatus|null $status 公開状態
     * @param  string|null        $sort   並び替え列
     * @param  string|null        $dir    並び替え方向
     */
    public function __construct(
        public ?string $query,
        public ?ContentStatus $status,
        public ?string $sort,
        public ?string $dir,
    ) {}
}
