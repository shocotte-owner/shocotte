<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\MemberLoginHistorySettingKey;
use App\Enums\RoleSlug;
use App\Models\MemberLoginHistory;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 会員ログイン履歴 GET /api/member/login-history と記録の契約
 */
final class MemberLoginHistoryTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
        Setting::query()->where('key', 'member_enabled')->update(['value' => '1']);
        Setting::query()->where('key', 'member_login_enabled')->update(['value' => '1']);
        Setting::query()->where('key', 'member_registration_enabled')->update(['value' => '1']);
        Setting::query()->where('key', MemberLoginHistorySettingKey::Enabled->value)->update(['value' => '1']);
        $this->disableMemberEmailVerification();
    }

    /** 未認証は 401 */
    public function test_login_history_unauthenticated_returns_401(): void
    {
        $this->getJson('/api/member/login-history')->assertUnauthorized();
    }

    /** 会員機能 OFF は 403 */
    public function test_login_history_forbidden_when_member_disabled(): void
    {
        Setting::query()->where('key', 'member_enabled')->update(['value' => '0']);
        $member = User::factory()->create(['role' => RoleSlug::Customer->value]);
        Sanctum::actingAs($member);

        $this->getJson('/api/member/login-history')
            ->assertForbidden()
            ->assertJsonStructure(['message']);
    }

    /** バックエンドユーザーは 403 */
    public function test_login_history_forbidden_for_backend_user(): void
    {
        $editor = User::factory()->editor()->create();
        Sanctum::actingAs($editor);

        $this->getJson('/api/member/login-history')->assertForbidden();
    }

    /** 履歴が無ければ 200 で events は空配列 */
    public function test_login_history_returns_empty_events_for_member_without_rows(): void
    {
        $member = User::factory()->create(['role' => RoleSlug::Customer->value]);
        Sanctum::actingAs($member);

        $this->getJson('/api/member/login-history')
            ->assertOk()
            ->assertJsonPath('events', []);
    }

    /** ログイン成功で 1 件記録され、GET で新しい順に返る */
    public function test_member_login_records_history_and_index_returns_it(): void
    {
        User::factory()->create([
            'email' => 'hist@example.com',
            'password' => 'password123',
            'role' => RoleSlug::Customer->value,
        ]);

        $this->postJson('/api/member/login', [
            'email' => 'hist@example.com',
            'password' => 'password123',
            'remember' => false,
        ])->assertOk();

        self::assertSame(1, MemberLoginHistory::query()->count());

        $member = User::query()->where('email', 'hist@example.com')->first();
        self::assertNotNull($member);
        Sanctum::actingAs($member);

        $response = $this->getJson('/api/member/login-history')
            ->assertOk()
            ->assertJsonCount(1, 'events')
            ->assertJsonStructure([
                'events' => [
                    [
                        'loggedInAt',
                        'clientSummary',
                    ],
                ],
            ]);

        $event = $response->json('events.0');
        self::assertIsArray($event);
        self::assertArrayNotHasKey('connectionSummary', $event);

        $stored = MemberLoginHistory::query()->first();
        self::assertNotNull($stored);
        self::assertNotFalse(filter_var($stored->connection_summary, FILTER_VALIDATE_IP));
    }

    /** 保持上限 ON で件数を超えると古い行が削除される */
    public function test_recorder_truncates_to_configured_max_entries(): void
    {
        Setting::query()->where('key', MemberLoginHistorySettingKey::RetentionLimited->value)
            ->update(['value' => '1']);
        Setting::query()->where('key', MemberLoginHistorySettingKey::MaxEntries->value)
            ->update(['value' => '50']);

        $member = User::factory()->create([
            'email' => 'cap@example.com',
            'password' => 'password123',
            'role' => RoleSlug::Customer->value,
        ]);

        $base = now()->subHours(1);
        $firstId = null;
        for ($i = 0; $i < 50; $i++) {
            $row = MemberLoginHistory::query()->create([
                'user_id' => $member->id,
                'logged_in_at' => $base->copy()->addSeconds($i),
                'client_summary' => 'Test / OS',
                'connection_summary' => '203.0.113.10',
            ]);
            if ($i === 0) {
                $firstId = $row->id;
            }
        }

        self::assertNotNull($firstId);

        $this->postJson('/api/member/login', [
            'email' => 'cap@example.com',
            'password' => 'password123',
        ])->assertOk();

        self::assertSame(50, MemberLoginHistory::query()->where('user_id', $member->id)->count());
        self::assertDatabaseMissing('member_login_histories', ['id' => $firstId]);
    }

    /** 保持上限 OFF のときはログインしても古い行を削除しない */
    public function test_recorder_keeps_all_rows_when_retention_unlimited(): void
    {
        Setting::query()->where('key', MemberLoginHistorySettingKey::RetentionLimited->value)
            ->update(['value' => '0']);

        $member = User::factory()->create([
            'email' => 'keep@example.com',
            'password' => 'password123',
            'role' => RoleSlug::Customer->value,
        ]);

        for ($i = 0; $i < 12; $i++) {
            MemberLoginHistory::query()->create([
                'user_id' => $member->id,
                'logged_in_at' => now()->subMinutes(12 - $i),
                'client_summary' => 'Test / OS',
                'connection_summary' => '203.0.113.10',
            ]);
        }

        $this->postJson('/api/member/login', [
            'email' => 'keep@example.com',
            'password' => 'password123',
        ])->assertOk();

        self::assertSame(13, MemberLoginHistory::query()->where('user_id', $member->id)->count());
    }

    /** マイページ API は表示件数上限だけ返す（保持とは独立） */
    public function test_login_history_index_respects_display_max(): void
    {
        Setting::query()->where('key', MemberLoginHistorySettingKey::DisplayMax->value)
            ->update(['value' => '3']);
        Setting::query()->where('key', MemberLoginHistorySettingKey::RetentionLimited->value)
            ->update(['value' => '0']);

        $member = User::factory()->create(['role' => RoleSlug::Customer->value]);
        for ($i = 0; $i < 5; $i++) {
            MemberLoginHistory::query()->create([
                'user_id' => $member->id,
                'logged_in_at' => now()->subMinutes(5 - $i),
                'client_summary' => 'Test / OS',
                'connection_summary' => '203.0.113.10',
            ]);
        }

        Sanctum::actingAs($member);

        $this->getJson('/api/member/login-history')
            ->assertOk()
            ->assertJsonCount(3, 'events');

        self::assertSame(5, MemberLoginHistory::query()->where('user_id', $member->id)->count());
    }

    /** 表示 OFF でも記録し、GET は空配列 */
    public function test_login_history_hidden_on_mypage_still_records_but_index_returns_empty(): void
    {
        Setting::query()->where('key', MemberLoginHistorySettingKey::Enabled->value)
            ->update(['value' => '0']);

        User::factory()->create([
            'email' => 'nohist@example.com',
            'password' => 'password123',
            'role' => RoleSlug::Customer->value,
        ]);

        $this->postJson('/api/member/login', [
            'email' => 'nohist@example.com',
            'password' => 'password123',
        ])->assertOk();

        self::assertSame(1, MemberLoginHistory::query()->count());

        $member = User::query()->where('email', 'nohist@example.com')->first();
        self::assertNotNull($member);
        Sanctum::actingAs($member);

        $this->getJson('/api/member/login-history')
            ->assertOk()
            ->assertJsonPath('events', []);
    }

    /** 会員登録直後の自動ログインでも 1 件記録される */
    public function test_register_with_auto_login_records_history(): void
    {
        $this->postJson('/api/member/register', [
            'email' => 'reg-hist@example.com',
            'password' => 'password123',
        ])->assertCreated();

        $member = User::query()->where('email', 'reg-hist@example.com')->first();
        self::assertNotNull($member);

        self::assertSame(1, MemberLoginHistory::query()->where('user_id', $member->id)->count());
    }

    /** 公開 settings は会員 OFF 時に履歴表示を 0 にする */
    public function test_public_settings_force_history_off_when_member_disabled(): void
    {
        Setting::query()->where('key', MemberLoginHistorySettingKey::Enabled->value)
            ->update(['value' => '1']);
        Setting::query()->where('key', 'member_enabled')->update(['value' => '0']);

        $this->getJson('/api/settings')
            ->assertOk()
            ->assertJsonPath('memberLoginHistoryEnabled', '0');
    }
}
