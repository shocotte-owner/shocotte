<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Member\Actions\RegisterMemberAction;
use App\Domain\Member\Actions\UpdateMemberPasswordAction;
use App\Domain\Member\Actions\UpdateMemberProfileAction;
use App\Domain\Member\Actions\WithdrawMemberAction;
use App\Domain\Member\Dto\MemberLoginContext;
use App\Domain\Member\Services\MemberPasswordService;
use App\Domain\Member\Services\MemberProfileService;
use App\Domain\User\Services\UserDeletionService;
use App\Enums\MemberWithdrawalEmailSettingKey;
use App\Enums\RoleSlug;
use App\Models\Setting;
use App\Models\User;
use App\Notifications\MemberWithdrawalNotification;
use Illuminate\Contracts\Container\BindingResolutionException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;
use Throwable;

/** 会員書き込み Action */
class MemberWriteActionsTest extends TestCase
{
    use RefreshDatabase;

    private RegisterMemberAction $register;

    private UpdateMemberProfileAction $updateProfile;

    private UpdateMemberPasswordAction $updatePassword;

    private WithdrawMemberAction $withdrawMember;

    /**
     * {@inheritDoc}
     *
     * @throws BindingResolutionException コンテナ解決に失敗した場合
     */
    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();
        $this->register = $this->app->make(RegisterMemberAction::class);
        $this->updateProfile = new UpdateMemberProfileAction(
            $this->app->make(MemberProfileService::class),
            new ActivityLogWriteService,
        );
        $this->updatePassword = new UpdateMemberPasswordAction(
            new MemberPasswordService,
            new ActivityLogWriteService,
        );
        $this->withdrawMember = $this->app->make(WithdrawMemberAction::class);
    }

    /** 会員ロールでユーザーを作成する（名前は null） */
    public function test_register_creates_customer(): void
    {
        $result = $this->register->execute(
            [
                'email' => 'member@example.com',
                'password' => Hash::make('secret'),
            ],
            new MemberLoginContext(null, null),
            'ja',
        );
        $user = $result->user;

        $this->assertSame(RoleSlug::Customer, $user->role);
        $this->assertNull($user->name);
        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'email' => 'member@example.com',
            'name' => null,
        ]);
        $this->assertDatabaseHas('activity_logs', [
            'action' => 'member.registered',
            'subject_id' => $user->id,
        ]);
    }

    /** プロフィール属性を更新する */
    public function test_update_profile_changes_name(): void
    {
        $user = User::factory()->create(['role' => RoleSlug::Customer->value, 'name' => 'Before']);

        $updated = $this->updateProfile->execute($user, ['name' => 'After']);

        $this->assertSame('After', $updated->user->name);
        $this->assertDatabaseHas('activity_logs', [
            'action' => 'member.profile.updated',
            'subject_id' => $user->id,
        ]);
    }

    /** パスワードをハッシュして保存する */
    public function test_update_password_hashes_value(): void
    {
        $user = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'password' => 'old-password',
        ]);

        $this->updatePassword->execute($user, 'old-password', 'new-password');

        $user->refresh();
        $this->assertTrue(Hash::check('new-password', $user->password));
        $this->assertDatabaseHas('activity_logs', [
            'action' => 'member.password.updated',
            'subject_id' => $user->id,
        ]);
    }

    /**
     * 退会は監査ログ記録後にアカウントを無効化する
     *
     * @throws Throwable 退会 transaction が失敗した場合
     */
    public function test_withdraw_deactivates_member_and_records_activity(): void
    {
        $user = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email' => 'withdraw@example.com',
        ]);

        $this->withdrawMember->execute($user, 'ja');

        $this->assertSoftDeleted('users', ['id' => $user->id]);
        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => UserDeletionService::MASKED_NAME,
            'email' => 'deleted.'.$user->id.'@shocotte.invalid',
        ]);
        $this->assertDatabaseHas('activity_logs', [
            'action' => 'member.withdrawn',
            'subject_id' => $user->id,
        ]);
        Notification::assertNothingSent();
    }

    /**
     * 退会メール ON なら匿名化前の宛先へ送る
     *
     * @throws Throwable 退会 transaction が失敗した場合
     */
    public function test_withdraw_sends_email_when_enabled(): void
    {
        Setting::query()->updateOrCreate(
            ['key' => MemberWithdrawalEmailSettingKey::Enabled->value],
            ['value' => '1', 'public_visible' => false],
        );

        $user = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email' => 'withdraw-mail@example.com',
            'name' => 'Withdraw User',
        ]);

        $this->withdrawMember->execute($user, 'ja');

        Notification::assertSentOnDemand(
            MemberWithdrawalNotification::class,
            static function (MemberWithdrawalNotification $notification, array $channels, object $notifiable): bool {
                return ($notifiable->routes['mail'] ?? null) === 'withdraw-mail@example.com';
            },
        );
        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'email' => 'deleted.'.$user->id.'@shocotte.invalid',
        ]);
    }

    /**
     * 会員機能 OFF なら退会メール設定 ON でも送らない
     *
     * @throws Throwable 退会 transaction が失敗した場合
     */
    public function test_withdraw_does_not_send_email_when_member_feature_disabled(): void
    {
        Setting::query()->updateOrCreate(
            ['key' => 'member_enabled'],
            ['value' => '0', 'public_visible' => true],
        );
        Setting::query()->updateOrCreate(
            ['key' => MemberWithdrawalEmailSettingKey::Enabled->value],
            ['value' => '1', 'public_visible' => false],
        );

        $user = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email' => 'no-mail@example.com',
        ]);

        $this->withdrawMember->execute($user, 'ja');

        Notification::assertNothingSent();
    }
}
