<?php

declare(strict_types=1);

namespace App\Domain\Page\Dto;

use App\Models\Page;

/**
 * 管理固定ページ出力用の計算済み状態
 */
final readonly class AdminPageResult
{
    /**
     * @param  Page                            $page         対象ページ
     * @param  boolean                         $hasFormParts Form partsを取得済みか
     * @param  list<array<string, mixed>>|null $formParts    正規化済みフォームパーツ
     */
    public function __construct(
        public Page $page,
        public bool $hasFormParts,
        public ?array $formParts,
    ) {}
}
