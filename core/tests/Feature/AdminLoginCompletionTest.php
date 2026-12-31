<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Enums\AdminTwoFactorSettingKey;
use App\Domain\Authorization\Services\AdminTotp;
use App\Models\ActivityLog;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Tests\TestCase;

/**
 * 追加認証の完了時の同時ログイン、remember、他端末の remember 無効化
 */
final class AdminLoginCompletionTest extends TestCase
{
    use RefreshDatabase;

    /** 二つの要求を続けて消費しても、reject_new ではログインは一つだけ */
    public function test_two_challenges_cannot_both_complete_under_reject_new(): void
    {
        config(['shocotte.admin_single_session_policy' => 'reject_new']);
        $this->travelTo('2026-10-23 12:00:00');
        [$admin, $code] = $this->enrolledAdmin();

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk();
        $firstCookie = session()->getId();

        $this->startNewGuestSession();
        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk();
        $this->keepBrowser();
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])
            ->assertOk()
            ->assertJsonPath('status', 'authenticated');
        $key = $admin->fresh()?->admin_session_key;
        $this->assertIsString($key);

        $this->withCredentials()->withCookie(session()->getName(), $firstCookie);
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])
            ->assertStatus(409)
            ->assertJsonPath('errorCode', 'alreadyLoggedIn');

        $this->assertSame(2, AdminAuthChallenge::query()->whereNotNull('consumed_at')->count());
        $this->assertSame(0, AdminAuthChallenge::query()->whereNull('consumed_at')->count());
        $this->assertSame(1, ActivityLog::query()->where('action', 'admin.login')->count());
        $this->assertSame($key, $admin->fresh()?->admin_session_key);
    }

    /** 認証条件が一致しない旧セッションは、reject_new でも新しいログインを拒まない */
    public function test_reject_new_allows_login_when_the_existing_session_condition_is_stale(): void
    {
        config(['shocotte.admin_single_session_policy' => 'reject_new']);
        $this->travelTo('2026-10-23 12:00:00');
        [$admin, $code] = $this->enrolledAdmin();
        $staleKey = 'stale-session-key';
        $admin->forceFill([
            'admin_session_key' => $staleKey,
            'admin_session_seen_at' => now(),
            'admin_session_auth_context' => null,
        ])->save();

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk();
        $this->keepBrowser();
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])
            ->assertOk()
            ->assertJsonPath('status', 'authenticated');

        $fresh = $admin->fresh();
        $this->assertInstanceOf(User::class, $fresh);
        $this->assertNotSame($staleKey, $fresh->admin_session_key);
        $this->assertSame('totp', $fresh->admin_session_auth_context);
    }

    /** remember と他端末無効化はコード確認の完了時だけ行う */
    public function test_remember_and_other_device_invalidation_wait_until_completion(): void
    {
        config(['shocotte.admin_single_session_policy' => 'invalidate_previous']);
        $this->travelTo('2026-10-23 12:00:00');
        [$admin, $code] = $this->enrolledAdmin();
        $previousToken = 'previous-remember-token';
        $admin->forceFill(['remember_token' => $previousToken])->save();

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
            'remember' => true,
        ])->assertOk()->assertJsonPath('status', 'challengeRequired');
        $this->assertSame($previousToken, $admin->fresh()?->remember_token);
        $this->assertStringNotContainsString('password123', (string) json_encode(session()->all()));
        $this->keepBrowser();

        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])
            ->assertOk()
            ->assertJsonPath('status', 'authenticated');
        $this->keepBrowser();

        $fresh = $admin->fresh();
        $this->assertInstanceOf(User::class, $fresh);
        $this->assertNotNull($fresh->remember_token);
        $this->assertNotSame($previousToken, $fresh->remember_token);
        $this->assertIsString(session('password_hash_web'));
        $this->assertStringNotContainsString('password123', (string) json_encode(session()->all()));
        $this->assertStringNotContainsString('password123', (string) AdminAuthChallenge::query()->first()?->toJson());
    }

    /**
     * @return array{0: User, 1: string}
     */
    private function enrolledAdmin(): array
    {
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create([
            'password' => 'password123',
            'remember_token' => null,
        ]);
        $secret = 'JBSWY3DPEHPK3PXP';
        AdminTwoFactorCredential::query()->create([
            'user_id' => $admin->id,
            'secret' => $secret,
            'confirmed_at' => now(),
        ]);

        return [$admin, app(AdminTotp::class)->currentCode($secret, now()->getTimestamp())];
    }

    /** 再生成後のセッションを次のリクエストへ渡す */
    private function keepBrowser(): static
    {
        return $this->withCredentials()->withCookie(session()->getName(), session()->getId());
    }

    /** 別ブラウザーとしてパスワード確認をやり直す */
    private function startNewGuestSession(): void
    {
        Auth::guard('web')->logout();
        $this->flushSession();
        $this->app['auth']->forgetGuards();
    }

    /** TOTP の二段階認証を有効にする */
    private function enableTwoFactor(): void
    {
        Setting::query()->updateOrCreate(
            ['key' => AdminTwoFactorSettingKey::Enabled->value],
            ['value' => '1', 'public_visible' => false],
        );
    }
}
