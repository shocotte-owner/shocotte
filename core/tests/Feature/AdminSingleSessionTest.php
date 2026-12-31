<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\RoleSlug;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 管理ログインは同一の管理者・編集者につき同時 1 セッション
 */
final class AdminSingleSessionTest extends TestCase
{
    use RefreshDatabase;

    /** 既定は新しいログインで以前のキーを無効にする */
    public function test_invalidate_previous_kicks_earlier_admin_session(): void
    {
        $admin = User::factory()->admin()->create(['password' => 'password123']);

        $this->postJson('/api/admin/login', $this->adminCredentials($admin))->assertOk();
        $firstKey = $admin->fresh()->admin_session_key;
        self::assertIsString($firstKey);

        $this->startNewGuestSession();
        $this->postJson('/api/admin/login', $this->adminCredentials($admin))->assertOk();
        $secondKey = $admin->fresh()->admin_session_key;
        self::assertIsString($secondKey);
        self::assertNotSame($firstKey, $secondKey);

        $this->actingAs($admin->fresh())
            ->withSession(['admin.session_key' => $firstKey])
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user', null);

        $this->actingAs($admin->fresh())
            ->withSession(['admin.session_key' => $firstKey])
            ->getJson('/api/admin/dashboard')
            ->assertUnauthorized();
    }

    /** reject_new は資格情報が正しくても新しいログインを 409 にする */
    public function test_reject_new_keeps_existing_admin_session(): void
    {
        config(['shocotte.admin_single_session_policy' => 'reject_new']);

        $admin = User::factory()->admin()->create(['password' => 'password123']);
        $this->postJson('/api/admin/login', $this->adminCredentials($admin))->assertOk();
        $firstKey = $admin->fresh()->admin_session_key;
        self::assertIsString($firstKey);

        $this->startNewGuestSession();
        $this->postJson('/api/admin/login', $this->adminCredentials($admin))
            ->assertStatus(409)
            ->assertJsonPath('message', __('admin.ui.auth.alreadyLoggedIn'))
            ->assertJsonMissing([
                'message' => '会員としてログイン中です。先に会員ログアウトしてください',
            ]);

        self::assertSame($firstKey, $admin->fresh()->admin_session_key);

        $this->actingAs($admin->fresh())
            ->withSession(['admin.session_key' => $firstKey])
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', $admin->email);
    }

    /** 同じセッションでの再ログインは通る */
    public function test_same_session_admin_relogin_succeeds(): void
    {
        $admin = User::factory()->admin()->create(['password' => 'password123']);

        $this->postJson('/api/admin/login', $this->adminCredentials($admin))->assertOk();
        $this->postJson('/api/admin/login', $this->adminCredentials($admin))->assertOk();

        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', $admin->email);
    }

    /** 編集者も同じ制御の対象 */
    public function test_editor_is_subject_to_single_session(): void
    {
        config(['shocotte.admin_single_session_policy' => 'reject_new']);

        $editor = User::factory()->editor()->create(['password' => 'password123']);
        $this->postJson('/api/admin/login', $this->adminCredentials($editor))->assertOk();
        self::assertIsString($editor->fresh()->admin_session_key);

        $this->startNewGuestSession();
        $this->postJson('/api/admin/login', $this->adminCredentials($editor))
            ->assertStatus(409);
    }

    /** 会員ログインはキーを発行せず、二重ログインしても管理の方針を適用しない */
    public function test_member_login_does_not_issue_admin_session_key(): void
    {
        $customer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'password' => 'password123',
        ]);

        $this->postJson('/api/member/login', [
            'email' => $customer->email,
            'password' => 'password123',
        ])->assertOk();
        self::assertNull($customer->fresh()->admin_session_key);

        $this->startNewGuestSession();
        $this->postJson('/api/member/login', [
            'email' => $customer->email,
            'password' => 'password123',
        ])->assertOk();
        self::assertNull($customer->fresh()->admin_session_key);

        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', $customer->email);
    }

    /** 不明な方針値は以前のセッションを切る側になる */
    public function test_unknown_policy_falls_back_to_invalidate_previous(): void
    {
        config(['shocotte.admin_single_session_policy' => 'not-a-policy']);

        $admin = User::factory()->admin()->create(['password' => 'password123']);
        $this->postJson('/api/admin/login', $this->adminCredentials($admin))->assertOk();
        $firstKey = $admin->fresh()->admin_session_key;

        $this->startNewGuestSession();
        $this->postJson('/api/admin/login', $this->adminCredentials($admin))->assertOk();

        self::assertNotSame($firstKey, $admin->fresh()->admin_session_key);
    }

    /** 公開設定にも管理設定一覧にも方針キーを出さない */
    public function test_session_policy_is_not_exposed_on_settings_apis(): void
    {
        $this->getJson('/api/settings')
            ->assertOk()
            ->assertJsonMissingPath('adminSingleSessionPolicy');

        Sanctum::actingAs(User::factory()->admin()->create());
        $keys = collect($this->getJson('/api/admin/settings')->assertOk()->json())
            ->pluck('key')
            ->all();
        self::assertNotContains('admin_single_session_policy', $keys);
        self::assertNotContains('adminSingleSessionPolicy', $keys);
    }

    /** 最終アクセスが寿命を過ぎていれば、印が残っていても reject_new で通す */
    public function test_reject_new_allows_login_after_session_lifetime(): void
    {
        config([
            'shocotte.admin_single_session_policy' => 'reject_new',
            'session.driver' => 'file',
            'session.lifetime' => 120,
        ]);

        $admin = User::factory()->admin()->create(['password' => 'password123']);
        $admin->forceFill([
            'admin_session_key' => 'stale-key',
            'admin_session_seen_at' => now()->subMinutes(121),
        ])->save();

        $this->postJson('/api/admin/login', $this->adminCredentials($admin))->assertOk();
        self::assertNotSame('stale-key', $admin->fresh()->admin_session_key);
    }

    /** 最終アクセスが寿命内なら、セッション本文を見ずに reject_new で止める */
    public function test_reject_new_blocks_while_last_access_is_within_lifetime(): void
    {
        config([
            'shocotte.admin_single_session_policy' => 'reject_new',
            'session.driver' => 'array',
            'session.lifetime' => 120,
        ]);

        $admin = User::factory()->admin()->create(['password' => 'password123']);
        $admin->forceFill([
            'admin_session_key' => 'live-other-session-key',
            'admin_session_seen_at' => now(),
        ])->save();

        $this->postJson('/api/admin/login', $this->adminCredentials($admin))->assertStatus(409);
        self::assertSame('live-other-session-key', $admin->fresh()->admin_session_key);
    }

    /** ログアウト後は reject_new でも再ログインできる */
    public function test_logout_clears_key_so_reject_new_allows_next_login(): void
    {
        config(['shocotte.admin_single_session_policy' => 'reject_new']);

        $admin = User::factory()->admin()->create(['password' => 'password123']);
        $this->postJson('/api/admin/login', $this->adminCredentials($admin))->assertOk();

        $this->postJson('/api/auth/logout')->assertOk();
        self::assertNull($admin->fresh()->admin_session_key);

        $this->postJson('/api/admin/login', $this->adminCredentials($admin))->assertOk();
        self::assertIsString($admin->fresh()->admin_session_key);
    }

    /** ログイン JSON にセッションキーを載せない */
    public function test_admin_login_response_omits_session_key(): void
    {
        $admin = User::factory()->admin()->create(['password' => 'password123']);

        $this->postJson('/api/admin/login', $this->adminCredentials($admin))
            ->assertOk()
            ->assertJsonMissingPath('sessionKey')
            ->assertJsonMissingPath('user.adminSessionKey');
    }

    /**
     * @param  User $user 対象
     * @return array{email: string, password: string}
     */
    private function adminCredentials(User $user): array
    {
        return [
            'email' => $user->email,
            'password' => 'password123',
        ];
    }

    /** キーを消さずに現在セッションだけ捨て、別ブラウザ相当にする */
    private function startNewGuestSession(): void
    {
        Auth::guard('web')->logout();
        $this->flushSession();
        $this->app['auth']->forgetGuards();
    }
}
