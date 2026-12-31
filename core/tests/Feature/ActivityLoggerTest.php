<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\Page;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * ActivityLogWriteService が管理操作・ログインを activity 一覧に記録することを固定する
 */
class ActivityLoggerTest extends TestCase
{
    use RefreshDatabase;

    /** 固定ページ CRUD で操作履歴が増える */
    public function test_page_crud_writes_activity_logs(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->assertSame(0, ActivityLog::query()->count());

        $create = $this->postJson('/api/admin/pages', [
            'title' => 'About',
            'slug' => 'about',
            'pageType' => 'normal',
            'status' => 'published',
            'visibility' => 'public',
        ])->assertCreated();

        $pageId = $create->json('id');
        $this->assertDatabaseHas('activity_logs', [
            'action' => 'page.created',
            'subject_type' => Page::class,
            'subject_id' => $pageId,
        ]);

        $this->putJson('/api/admin/pages/'.$pageId, [
            'title' => 'About Us',
            'slug' => 'about',
            'pageType' => 'normal',
            'status' => 'published',
            'visibility' => 'public',
            'updatedAt' => $create->json('updatedAt'),
        ])->assertOk();

        $this->assertDatabaseHas('activity_logs', [
            'action' => 'page.updated',
            'subject_id' => $pageId,
        ]);

        $this->deleteJson('/api/admin/pages/'.$pageId)->assertNoContent();

        $this->assertDatabaseHas('activity_logs', [
            'action' => 'page.deleted',
            'subject_id' => $pageId,
        ]);

        $this->assertSame(3, ActivityLog::query()->count());
    }

    /** 管理ログイン成功で admin.login が記録される */
    public function test_admin_login_writes_activity_log(): void
    {
        $admin = User::factory()->admin()->create(['password' => 'password123']);

        $this->assertSame(0, ActivityLog::query()->count());

        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.10'])
            ->postJson('/api/admin/login', [
                'email' => $admin->email,
                'password' => 'password123',
            ])->assertOk();

        $log = ActivityLog::query()->where('action', 'admin.login')->first();
        self::assertNotNull($log);
        self::assertSame('203.0.113.10', $log->context['ip'] ?? null);
    }

    /** 記録された操作は activity 一覧 API に含まれる */
    public function test_activity_index_includes_logged_actions(): void
    {
        $admin = User::factory()->admin()->create(['password' => 'password123']);
        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/pages', [
            'title' => 'Contact',
            'slug' => 'contact',
            'pageType' => 'normal',
            'status' => 'published',
            'visibility' => 'public',
        ])->assertCreated();

        $response = $this->getJson('/api/admin/activity')->assertOk();

        $actions = collect($response->json('data'))->pluck('action')->all();
        $this->assertContains('page.created', $actions);
    }
}
