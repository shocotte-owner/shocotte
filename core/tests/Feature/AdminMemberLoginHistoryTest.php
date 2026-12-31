<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\MemberLoginHistorySettingKey;
use App\Enums\RoleSlug;
use App\Models\MemberLoginHistory;
use App\Models\Setting;
use App\Models\User;
use App\Support\AdminListPerPage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 管理 GET /api/admin/users/{user}/login-history（ページネーション）
 */
final class AdminMemberLoginHistoryTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /** 未認証は 401 */
    public function test_unauthenticated_returns_401(): void
    {
        $member = User::factory()->create(['role' => RoleSlug::Customer->value]);

        $this->getJson("/api/admin/users/{$member->id}/login-history")
            ->assertUnauthorized();
    }

    /** editor は users.manage がなく 403 */
    public function test_editor_forbidden(): void
    {
        $editor = User::factory()->editor()->create();
        $member = User::factory()->create(['role' => RoleSlug::Customer->value]);
        Sanctum::actingAs($editor);

        $this->getJson("/api/admin/users/{$member->id}/login-history")
            ->assertForbidden();
    }

    /** 管理ユーザ対象は 404 */
    public function test_backend_user_target_returns_404(): void
    {
        $admin = User::factory()->admin()->create();
        $editor = User::factory()->editor()->create();
        Sanctum::actingAs($admin);

        $this->getJson("/api/admin/users/{$editor->id}/login-history")
            ->assertNotFound();
    }

    /** 会員対象は paginator・IP 付き。マイページ表示 OFF でも返す */
    public function test_returns_paginated_data_with_connection_even_when_public_hidden(): void
    {
        Setting::query()->where('key', MemberLoginHistorySettingKey::Enabled->value)
            ->update(['value' => '0']);

        $admin = User::factory()->admin()->create();
        $member = User::factory()->create(['role' => RoleSlug::Customer->value]);
        MemberLoginHistory::query()->create([
            'user_id' => $member->id,
            'logged_in_at' => Carbon::now()->subMinute(),
            'client_summary' => 'Mozilla/5.0',
            'connection_summary' => '203.0.113.10',
        ]);
        Sanctum::actingAs($admin);

        $response = $this->getJson("/api/admin/users/{$member->id}/login-history")
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.clientSummary', 'Mozilla/5.0')
            ->assertJsonPath('data.0.connectionSummary', '203.0.113.10')
            ->assertJsonStructure([
                'data' => [
                    [
                        'id',
                        'loggedInAt',
                        'clientSummary',
                        'connectionSummary',
                    ],
                ],
                'links',
                'total',
                'currentPage',
                'lastPage',
            ]);

        self::assertIsString($response->json('data.0.loggedInAt'));
        self::assertIsInt($response->json('data.0.id'));
    }

    /** perPage + page で正しい切片を返し、番号は省略される */
    public function test_paginates_with_per_page_and_page(): void
    {
        $admin = User::factory()->admin()->create();
        $member = User::factory()->create(['role' => RoleSlug::Customer->value]);
        $perPage = AdminListPerPage::allowed()[0] ?? 10;
        // onEachSide=1 で省略が出る最低 lastPage（(1*2)+8 = 10）を超える件数
        $total = ($perPage * 11) + 2;

        for ($i = 0; $i < $total; $i++) {
            MemberLoginHistory::query()->create([
                'user_id' => $member->id,
                'logged_in_at' => Carbon::now()->subMinutes($i),
                'client_summary' => "client-{$i}",
                'connection_summary' => '203.0.113.'.(($i % 250) + 1),
            ]);
        }

        Sanctum::actingAs($admin);

        $page1 = $this->getJson(
            "/api/admin/users/{$member->id}/login-history?perPage={$perPage}&page=1",
        )->assertOk();

        self::assertSame($total, $page1->json('total'));
        self::assertCount($perPage, $page1->json('data'));
        self::assertSame('client-0', $page1->json('data.0.clientSummary'));

        $labels = collect($page1->json('links'))->pluck('label')->all();
        self::assertContains('...', $labels);

        $page2 = $this->getJson(
            "/api/admin/users/{$member->id}/login-history?perPage={$perPage}&page=2",
        )->assertOk();

        self::assertCount($perPage, $page2->json('data'));
        self::assertSame("client-{$perPage}", $page2->json('data.0.clientSummary'));
    }

    /** 退会済み会員も履歴を取得できる */
    public function test_trashed_customer_history_is_reachable(): void
    {
        $admin = User::factory()->admin()->create();
        $member = User::factory()->create(['role' => RoleSlug::Customer->value]);
        MemberLoginHistory::query()->create([
            'user_id' => $member->id,
            'logged_in_at' => Carbon::now(),
            'client_summary' => 'Safari',
            'connection_summary' => '198.51.100.7',
        ]);
        $member->delete();
        Sanctum::actingAs($admin);

        $this->getJson("/api/admin/users/{$member->id}/login-history")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.connectionSummary', '198.51.100.7');
    }

    /** q で日付・UA・IP を横断検索できる */
    public function test_filters_by_single_query(): void
    {
        config(['app.timezone' => 'Asia/Tokyo']);

        $admin = User::factory()->admin()->create();
        $member = User::factory()->create(['role' => RoleSlug::Customer->value]);

        MemberLoginHistory::query()->create([
            'user_id' => $member->id,
            'logged_in_at' => Carbon::parse('2026-07-10 12:00:00', 'Asia/Tokyo'),
            'client_summary' => 'Mozilla/5.0 Chrome',
            'connection_summary' => '203.0.113.50',
        ]);
        MemberLoginHistory::query()->create([
            'user_id' => $member->id,
            'logged_in_at' => Carbon::parse('2026-07-11 09:00:00', 'Asia/Tokyo'),
            'client_summary' => 'Safari',
            'connection_summary' => '198.51.100.1',
        ]);
        MemberLoginHistory::query()->create([
            'user_id' => $member->id,
            'logged_in_at' => Carbon::parse('2026-07-10 18:00:00', 'Asia/Tokyo'),
            'client_summary' => 'Mozilla/5.0 Firefox',
            'connection_summary' => '203.0.113.99',
        ]);

        Sanctum::actingAs($admin);

        $this->getJson("/api/admin/users/{$member->id}/login-history?q=Chrome")
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.clientSummary', 'Mozilla/5.0 Chrome');

        $this->getJson("/api/admin/users/{$member->id}/login-history?q=198.51")
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.connectionSummary', '198.51.100.1');

        $this->getJson("/api/admin/users/{$member->id}/login-history?q=2026-07-10")
            ->assertOk()
            ->assertJsonPath('total', 2);

        $this->getJson("/api/admin/users/{$member->id}/login-history?q=Mozilla")
            ->assertOk()
            ->assertJsonPath('total', 2);
    }
}
