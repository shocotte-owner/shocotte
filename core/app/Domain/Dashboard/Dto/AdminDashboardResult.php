<?php

declare(strict_types=1);

namespace App\Domain\Dashboard\Dto;

use Carbon\Carbon;
use Illuminate\Support\Collection;

/**
 * 管理ダッシュボード集計結果
 */
final readonly class AdminDashboardResult
{
    /**
     * @param  Collection<int, array{id: int, title: string, slug: string, updated_at: Carbon|null, type: string}> $recentContent     最近のコンテンツ（権限のある種別のみ。無ければ空）
     * @param  integer|null                                                                                        $memberCount       有効会員数（権限なしは null）
     * @param  integer|null                                                                                        $unreadSubmissions 未読フォーム件数（権限なしは null）
     */
    public function __construct(
        public Collection $recentContent,
        public ?int $memberCount,
        public ?int $unreadSubmissions,
    ) {}
}
