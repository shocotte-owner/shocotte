<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\ActivityLog\Actions\PaginateAdminActivityLogsAction;
use App\Domain\ActivityLog\Dto\ActivityLogReadResult;
use App\Domain\ActivityLog\Dto\AdminActivityListCriteria;
use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Contracts\Container\BindingResolutionException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** 操作履歴読み取り Action */
class ActivityLogReadActionsTest extends TestCase
{
    use RefreshDatabase;

    /** 既定は created_at・ID 昇順にページネーションし user を先読みする */
    public function test_paginate_orders_by_created_at_and_id_asc_and_loads_user(): void
    {
        $user = User::factory()->create([
            'name' => ' ',
            'email' => 'logger@example.test',
        ]);
        $sameTime = now()->startOfSecond();
        $olderTime = ActivityLog::factory()->create([
            'user_id' => $user->id,
            'created_at' => $sameTime->copy()->subMinute(),
        ]);
        $first = ActivityLog::factory()->create([
            'user_id' => $user->id,
            'created_at' => $sameTime,
        ]);
        $second = ActivityLog::factory()->create([
            'user_id' => $user->id,
            'created_at' => $sameTime,
        ]);

        $paginator = $this->app->make(PaginateAdminActivityLogsAction::class)
            ->execute(AdminActivityListCriteria::empty());

        $this->assertSame(
            [$olderTime->id, $first->id, $second->id],
            collect($paginator->items())->pluck('activityLog.id')->all(),
        );

        $firstRow = $paginator->items()[0] ?? null;
        $this->assertInstanceOf(ActivityLogReadResult::class, $firstRow);
        $this->assertTrue($firstRow->activityLog->relationLoaded('user'));
        $this->assertSame('logger', $firstRow->userDisplayName);
    }

    /** description 絞込と causer 絞込を適用する
     *
     * @throws BindingResolutionException コンテナ解決が失敗した場合.
     */
    public function test_paginate_applies_description_and_causer_filters(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $match = ActivityLog::factory()->create([
            'user_id' => $alice->id,
            'action' => 'article.created',
        ]);
        ActivityLog::factory()->create([
            'user_id' => $bob->id,
            'action' => 'page.deleted',
        ]);

        $query = new AdminActivityListCriteria('article', $alice->id, null, null);
        $paginator = $this->app->make(PaginateAdminActivityLogsAction::class)->execute($query);

        $this->assertSame(
            [$match->id],
            collect($paginator->items())->pluck('activityLog.id')->all(),
        );
    }
}
