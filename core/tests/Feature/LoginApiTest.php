<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\RoleSlug;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

/**
 * 管理ログイン・会員ログイン・パスワード再設定送信の入力検証契約を固定する
 *
 * 各エンドポイントは FormRequest（AdminLoginRequest / MemberLoginRequest /
 * MemberPasswordResetSendRequest）に validate() を委ねる
 */
class LoginApiTest extends TestCase
{
    use RefreshDatabase;

    /** 管理ログインは email/password 必須で 422 camelCase errors */
    public function test_admin_login_validates_credentials(): void
    {
        $response = $this->postJson('/api/admin/login', [])->assertUnprocessable();

        $this->assertSame(['email', 'password'], array_keys($response->json('errors')));
    }

    /** 管理ログインは正しい資格情報で成功する */
    public function test_admin_login_succeeds_with_valid_credentials(): void
    {
        $admin = User::factory()->admin()->create(['password' => 'password123']);

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk()
            ->assertJsonPath('user.email', $admin->email);
    }

    /** remember=true でログインすると remember_token が保存される */
    public function test_admin_login_with_remember_sets_remember_token(): void
    {
        $admin = User::factory()->admin()->create([
            'password' => 'password123',
            'remember_token' => null,
        ]);

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
            'remember' => true,
        ])->assertOk();

        $this->assertNotNull($admin->fresh()->remember_token);
    }

    /** remember 省略時は remember_token を設定しない */
    public function test_admin_login_without_remember_does_not_set_token(): void
    {
        $admin = User::factory()->admin()->create([
            'password' => 'password123',
            'remember_token' => null,
        ]);

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk();

        $this->assertNull($admin->fresh()->remember_token);
    }

    /** 会員ログインは email/password 必須で 422 camelCase errors */
    public function test_member_login_validates_credentials(): void
    {
        $response = $this->postJson('/api/member/login', [])->assertUnprocessable();

        $this->assertSame(['email', 'password'], array_keys($response->json('errors')));
    }

    /** 会員ログインは正しい資格情報で成功する */
    public function test_member_login_succeeds_with_valid_credentials(): void
    {
        $customer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'password' => 'password123',
        ]);

        $this->postJson('/api/member/login', [
            'email' => $customer->email,
            'password' => 'password123',
        ])->assertOk()
            ->assertJsonPath('user.email', $customer->email);
    }

    /** ログイン不可の編集者は管理ログインできない */
    public function test_admin_login_rejects_login_disabled_editor(): void
    {
        $editor = User::factory()->editor()->create([
            'password' => 'password123',
            'login_disabled' => true,
        ]);

        $this->postJson('/api/admin/login', [
            'email' => $editor->email,
            'password' => 'password123',
        ])->assertForbidden()
            ->assertJsonPath(
                'message',
                'このアカウントはログインを停止されています。管理者にお問い合わせください',
            );
    }

    /** ログイン不可の会員は会員ログインできない */
    public function test_member_login_rejects_login_disabled_customer(): void
    {
        $customer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'password' => 'password123',
            'login_disabled' => true,
        ]);

        $this->postJson('/api/member/login', [
            'email' => $customer->email,
            'password' => 'password123',
        ])->assertForbidden()
            ->assertJsonPath(
                'message',
                'このアカウントはログインを停止されています。管理者にお問い合わせください',
            );
    }

    /** パスワード再設定送信は email 必須で 422 */
    public function test_password_reset_send_validates_email(): void
    {
        $response = $this->postJson('/api/member/password-reset', [])->assertUnprocessable();

        $this->assertSame(['email'], array_keys($response->json('errors')));
    }

    /** パスワード再設定送信は未登録メールでも 200 ok（列挙抑止） */
    public function test_password_reset_send_returns_ok_for_unknown_email(): void
    {
        $this->postJson('/api/member/password-reset', [
            'email' => 'unknown@example.com',
        ])->assertOk()
            ->assertExactJson(['ok' => true]);
    }

    /** 有効なトークンで会員パスワード再設定を完了する */
    public function test_password_reset_complete_updates_customer_password(): void
    {
        $customer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'password' => 'old-password',
        ]);
        $token = Password::broker()->createToken($customer);

        $this->postJson('/api/member/password-reset/complete', [
            'email' => $customer->email,
            'token' => $token,
            'password' => 'newpassword123',
            'passwordConfirmation' => 'newpassword123',
        ])->assertOk()
            ->assertExactJson(['ok' => true]);

        self::assertTrue(Hash::check('newpassword123', $customer->refresh()->password));
    }

    /** 無効な再設定トークンは既存messageの422を返す */
    public function test_password_reset_complete_rejects_invalid_token(): void
    {
        $customer = User::factory()->create(['role' => RoleSlug::Customer->value]);

        $this->postJson('/api/member/password-reset/complete', [
            'email' => $customer->email,
            'token' => 'invalid-token',
            'password' => 'newpassword123',
            'passwordConfirmation' => 'newpassword123',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email'])
            ->assertJsonPath(
                'errors.email.0',
                'リンクが無効か期限切れです。もう一度お試しください',
            );
    }

    /** ログイン中は再設定送信を利用できない */
    public function test_password_reset_send_rejects_authenticated_member(): void
    {
        $customer = User::factory()->create(['role' => RoleSlug::Customer->value]);
        $this->actingAs($customer);

        $this->postJson('/api/member/password-reset', [
            'email' => $customer->email,
        ])->assertForbidden()
            ->assertJsonPath(
                'message',
                'ログイン中はパスワード再設定を利用できません。先にログアウトしてください',
            );
    }

    /** ログイン中は再設定完了を利用できない */
    public function test_password_reset_complete_rejects_authenticated_member(): void
    {
        $customer = User::factory()->create(['role' => RoleSlug::Customer->value]);
        $this->actingAs($customer);

        $this->postJson('/api/member/password-reset/complete', [
            'email' => $customer->email,
            'token' => 'unused',
            'password' => 'newpassword123',
            'passwordConfirmation' => 'newpassword123',
        ])->assertForbidden()
            ->assertJsonPath(
                'message',
                'ログイン中はパスワード再設定を利用できません',
            );
    }
}
