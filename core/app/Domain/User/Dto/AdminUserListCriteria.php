<?php

declare(strict_types=1);

namespace App\Domain\User\Dto;

/**
 * 管理画面ユーザー一覧の検索・並び順
 */
final readonly class AdminUserListCriteria
{
    /**
     * @param  string|null $q    名前 / メール検索語
     * @param  string|null $sort ソート列（未指定時はセグメント別デフォルト）
     * @param  string|null $dir  ソート方向
     */
    public function __construct(
        public ?string $q,
        public ?string $sort,
        public ?string $dir,
    ) {}

    /** フィルタなし（セグメント別デフォルトソート） */
    public static function empty(): self
    {
        return new self(null, null, null);
    }
}
