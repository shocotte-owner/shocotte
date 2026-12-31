<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Setting\Services\SettingWriteService;
use App\Domain\User\Services\UserDeletionService;
use App\Enums\MemberWithdrawalEmailSettingKey;
use App\Enums\RoleSlug;
use App\Models\Setting;
use App\Models\User;
use App\Notifications\MemberWithdrawalNotification;
use Exception;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 会員 API（登録・プロフィール・パスワード・退会）の契約
 */
class MemberApiTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
        $this->disableMemberEmailVerification();
    }

    /** 登録 → ログイン → プロフィール更新 → パスワード変更 → 退会 */
    public function test_member_lifecycle(): void
    {
        $this->withSession([]);

        $register = $this->postJson('/api/member/register', [
            'email' => 'member@example.com',
            'password' => 'password123',
        ])->assertCreated()
            ->assertJsonPath('user.email', 'member@example.com')
            ->assertJsonPath('user.name', null)
            ->assertJsonPath('user.role', RoleSlug::Customer->value);

        $userId = $register->json('user.id');

        $this->assertDatabaseHas('activity_logs', [
            'action' => 'member.registered',
            'subject_id' => $userId,
        ]);
        $this->assertDatabaseHas('users', [
            'id' => $userId,
            'name' => null,
        ]);

        $this->getJson('/api/member/profile')
            ->assertOk()
            ->assertJsonPath('email', 'member@example.com')
            ->assertJsonPath('name', null);

        $this->putJson('/api/member/profile', [
            'name' => 'Member Updated',
            'email' => 'member@example.com',
        ])->assertOk()
            ->assertJsonPath('name', 'Member Updated');

        $this->assertDatabaseHas('activity_logs', [
            'action' => 'member.profile.updated',
            'subject_id' => $userId,
        ]);

        $this->putJson('/api/member/password', [
            'currentPassword' => 'password123',
            'password' => 'newpassword123',
            'passwordConfirmation' => 'newpassword123',
        ])->assertOk();

        $this->postJson('/api/auth/logout')->assertOk();

        $this->postJson('/api/member/login', [
            'email' => 'member@example.com',
            'password' => 'newpassword123',
        ])->assertOk();

        $this->postJson('/api/member/withdraw')->assertOk();

        $this->assertSoftDeleted('users', ['id' => $userId]);
        $this->assertDatabaseHas('users', [
            'id' => $userId,
            'name' => UserDeletionService::MASKED_NAME,
            'email' => 'deleted.'.$userId.'@shocotte.invalid',
        ]);
        $this->assertDatabaseHas('activity_logs', [
            'action' => 'member.withdrawn',
            'subject_id' => $userId,
        ]);

        $this->assertFalse(
            Auth::guard('web')->attempt([
                'email' => 'member@example.com',
                'password' => 'newpassword123',
            ]),
        );

        $this->postJson('/api/member/register', [
            'email' => 'member@example.com',
            'password' => 'password123',
        ])->assertCreated()
            ->assertJsonPath('user.email', 'member@example.com')
            ->assertJsonPath('user.name', null);
    }

    /** 登録で任意の name を渡せる */
    public function test_register_accepts_optional_name(): void
    {
        $this->postJson('/api/member/register', [
            'email' => 'named-member@example.com',
            'password' => 'password123',
            'name' => 'デモ太郎',
        ])->assertCreated()
            ->assertJsonPath('user.email', 'named-member@example.com')
            ->assertJsonPath('user.name', 'デモ太郎');

        $this->assertDatabaseHas('users', [
            'email' => 'named-member@example.com',
            'name' => 'デモ太郎',
        ]);
    }

    /** プロフィールで名前を空にすると null になる */
    public function test_profile_clears_name_to_null(): void
    {
        $user = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email' => 'clear-name@example.com',
        ]);
        Sanctum::actingAs($user);

        $this->putJson('/api/member/profile', [
            'name' => '',
            'email' => 'clear-name@example.com',
        ])->assertOk()
            ->assertJsonPath('name', null);

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => null,
        ]);
    }

    /** 422 errors は camelCase（name は不要） */
    public function test_register_validation_uses_camel_case(): void
    {
        $response = $this->postJson('/api/member/register', [])->assertUnprocessable();

        $errorKeys = array_keys($response->json('errors'));
        $this->assertContains('email', $errorKeys);
        $this->assertContains('password', $errorKeys);
        $this->assertNotContains('name', $errorKeys);
        $this->assertNotContains('password_confirmation', $errorKeys);
    }

    /** 登録済みメールアドレスはDomain判定から422 emailを返す */
    public function test_register_rejects_duplicate_email(): void
    {
        $existing = User::factory()->create(['role' => RoleSlug::Customer->value]);

        $this->postJson('/api/member/register', [
            'email' => $existing->email,
            'password' => 'password123',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    /** プロフィール更新で他ユーザーのメールアドレスを利用できない */
    public function test_profile_rejects_duplicate_email(): void
    {
        $member = User::factory()->create(['role' => RoleSlug::Customer->value]);
        $other = User::factory()->create(['role' => RoleSlug::Customer->value]);
        Sanctum::actingAs($member);

        $this->putJson('/api/member/profile', [
            'name' => $member->name,
            'email' => $other->email,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    /**
     * 退会メール ON なら API 退会後に退会前アドレスへ送る
     *
     * @throws Exception 設定更新や通知検証で失敗した場合
     */
    public function test_withdraw_sends_withdrawal_email_when_enabled(): void
    {
        Notification::fake();
        Setting::query()->updateOrCreate(
            ['key' => MemberWithdrawalEmailSettingKey::Enabled->value],
            ['value' => '1', 'public_visible' => false],
        );

        $user = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email' => 'api-withdraw@example.com',
            'name' => 'Api Withdraw',
            'password' => 'password123',
        ]);
        Sanctum::actingAs($user);

        $this->postJson('/api/member/withdraw')->assertOk();

        Notification::assertSentOnDemand(
            MemberWithdrawalNotification::class,
            static function (MemberWithdrawalNotification $notification, array $channels, object $notifiable): bool {
                return ($notifiable->routes['mail'] ?? null) === 'api-withdraw@example.com';
            },
        );
        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'email' => 'deleted.'.$user->id.'@shocotte.invalid',
        ]);
    }

    /** 現在のパスワード不一致は日本語メッセージで 422 */
    public function test_password_update_wrong_current_password_returns_japanese_message(): void
    {
        $user = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'password' => 'password123',
        ]);
        Sanctum::actingAs($user);

        $this->putJson('/api/member/password', [
            'currentPassword' => 'wrong-password',
            'password' => 'newpassword123',
            'passwordConfirmation' => 'newpassword123',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['currentPassword']);
    }
}
