<?php

declare(strict_types=1);

namespace App\Domain\ActivityLog\Dto;

/**
 * 管理画面操作履歴一覧の検索・並び順
 */
final readonly class AdminActivityListCriteria
{
    /**
     * @param  string|null  $description 操作（action）の部分一致検索語
     * @param  integer|null $causer      実行者 user_id
     * @param  string|null  $sort        ソート列（未指定時は created_at・ID 昇順）
     * @param  string|null  $dir         ソート方向
     */
    public function __construct(
        public ?string $description,
        public ?int $causer,
        public ?string $sort,
        public ?string $dir,
    ) {}

    /** フィルタなし（デフォルトソート） */
    public static function empty(): self
    {
        return new self(null, null, null, null);
    }
}
