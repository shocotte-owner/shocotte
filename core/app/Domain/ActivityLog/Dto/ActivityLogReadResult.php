<?php

declare(strict_types=1);

namespace App\Domain\ActivityLog\Dto;

use App\Models\ActivityLog;

/**
 * 操作履歴出力用の計算済み状態
 */
final readonly class ActivityLogReadResult
{
    /**
     * @param  ActivityLog  $activityLog     操作履歴
     * @param  integer|null $userId          実行者ID
     * @param  string|null  $userDisplayName 計算済み実行者表示名
     */
    public function __construct(
        public ActivityLog $activityLog,
        public ?int $userId,
        public ?string $userDisplayName,
    ) {}
}
