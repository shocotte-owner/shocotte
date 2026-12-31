<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Dashboard\Actions\LoadAdminDashboardAction;
use App\Models\Article;
use App\Models\FormSubmission;
use App\Models\Page;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\SetsEnabledModules;
use Tests\TestCase;

/** 管理ダッシュボード集計 Action */
class LoadAdminDashboardActionTest extends TestCase
{
    use RefreshDatabase;
    use SetsEnabledModules;

    /** 最近コンテンツは article/page を混ぜて新しい順に最大5件 */
    public function test_recent_content_merges_and_limits_to_five(): void
    {
        $newestArticle = Article::factory()->create([
            'title' => 'Newest Article',
            'updated_at' => now()->subMinutes(1),
        ]);
        $newerPage = Page::factory()->create([
            'title' => 'Newer Page',
            'updated_at' => now()->subMinutes(2),
        ]);
        Article::factory()->create([
            'title' => 'Third',
            'updated_at' => now()->subMinutes(3),
        ]);
        Page::factory()->create([
            'title' => 'Fourth',
            'updated_at' => now()->subMinutes(4),
        ]);
        Article::factory()->create([
            'title' => 'Fifth',
            'updated_at' => now()->subMinutes(5),
        ]);
        Article::factory()->create([
            'title' => 'Excluded',
            'updated_at' => now()->subMinutes(6),
        ]);

        $result = app(LoadAdminDashboardAction::class)->execute(User::factory()->admin()->create());

        $this->assertCount(5, $result->recentContent);
        $this->assertSame(
            [$newestArticle->id, $newerPage->id],
            [
                $result->recentContent[0]['id'],
                $result->recentContent[1]['id'],
            ],
        );
        $this->assertSame(['article', 'page'], [
            $result->recentContent[0]['type'],
            $result->recentContent[1]['type'],
        ]);
    }

    /** inbox.view がある管理者には未読件数を返す */
    public function test_unread_submissions_for_admin(): void
    {
        FormSubmission::factory()->create(['viewed_at' => null]);
        FormSubmission::factory()->create(['viewed_at' => now()]);
        User::factory()->create();

        $result = app(LoadAdminDashboardAction::class)->execute(User::factory()->admin()->create());

        $this->assertSame(1, $result->unreadSubmissions);
        $this->assertSame(1, $result->memberCount);
    }

    /** inbox.view がない編集者には未読件数を載せない */
    public function test_unread_submissions_null_for_editor(): void
    {
        FormSubmission::factory()->create(['viewed_at' => null]);

        $result = app(LoadAdminDashboardAction::class)->execute(User::factory()->editor()->create());

        $this->assertNull($result->unreadSubmissions);
    }

    /** users.manage がない編集者には会員数を載せない */
    public function test_member_count_null_for_editor(): void
    {
        User::factory()->create();

        $result = app(LoadAdminDashboardAction::class)->execute(User::factory()->editor()->create());

        $this->assertNull($result->memberCount);
    }
}
