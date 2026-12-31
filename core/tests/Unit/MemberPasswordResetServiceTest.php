<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Member\Actions\CompleteMemberPasswordResetAction;
use App\Domain\Member\Actions\SendMemberPasswordResetAction;
use App\Domain\Member\Exceptions\InvalidMemberPasswordReset;
use App\Domain\Member\Services\MemberPasswordResetService;
use App\Enums\RoleSlug;
use App\Models\User;
use App\Notifications\MemberPasswordResetNotification;
use Exception;
use Illuminate\Contracts\Container\BindingResolutionException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

/**
 * 会員パスワード再設定のActionとService境界
 */
final class MemberPasswordResetServiceTest extends TestCase
{
    use RefreshDatabase;

    private MemberPasswordResetService $service;

    /** {@inheritDoc}
     *
     * @throws BindingResolutionException コンテナ解決に失敗した場合.
     */
    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();
        $this->service = $this->app->make(MemberPasswordResetService::class);
    }

    /** 送信Actionは存在する会員にだけ再設定通知を送る
     *
     * @throws Exception 失敗した場合.
     */
    public function test_send_action_notifies_customer(): void
    {
        $member = User::factory()->create(['role' => RoleSlug::Customer->value]);
        $action = new SendMemberPasswordResetAction($this->service);

        $action->execute($member->email, 'ja');

        Notification::assertSentTo($member, MemberPasswordResetNotification::class);
    }

    /** 管理ユーザーへの送信要求も列挙せず通知しない */
    public function test_send_service_ignores_backend_account(): void
    {
        $admin = User::factory()->admin()->create();

        $this->service->sendResetLink($admin->email, 'ja');

        Notification::assertNothingSent();
    }

    /** 完了Actionは有効なトークンで会員パスワードを更新する */
    public function test_complete_action_resets_customer_password(): void
    {
        $member = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'password' => 'old-password',
        ]);
        $token = Password::broker()->createToken($member);
        $action = new CompleteMemberPasswordResetAction($this->service);

        $action->execute(
            $member->email,
            $token,
            'new-password',
            'new-password',
        );

        self::assertTrue(Hash::check('new-password', $member->refresh()->password));
    }

    /** 無効なトークンは専用Domain例外を投げる */
    public function test_complete_service_rejects_invalid_token(): void
    {
        $member = User::factory()->create(['role' => RoleSlug::Customer->value]);

        $this->expectException(InvalidMemberPasswordReset::class);

        $this->service->reset(
            $member->email,
            'invalid-token',
            'new-password',
            'new-password',
        );
    }
}
