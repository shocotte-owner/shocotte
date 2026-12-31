<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Member\Exceptions\InvalidMemberEmailVerificationLink;
use App\Domain\Member\Exceptions\MemberEmailVerificationForbidden;
use App\Domain\Member\Exceptions\MemberNotFound;
use App\Domain\Member\Services\MemberEmailVerificationNotificationService;
use App\Domain\Member\Services\MemberEmailVerificationService;
use App\Enums\RoleSlug;
use App\Models\ActivityLog;
use App\Models\User;
use App\Notifications\MemberVerifyEmailNotification;
use Exception;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

/**
 * 会員メールアドレス手動認証サービス
 */
final class MemberEmailVerificationServiceTest extends TestCase
{
    use RefreshDatabase;

    private MemberEmailVerificationService $service;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();
        $this->service = new MemberEmailVerificationService(new ActivityLogWriteService);
    }

    /** 未認証会員を認証済みにして操作履歴を残す */
    public function test_verifies_unverified_customer(): void
    {
        $member = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email_verified_at' => null,
        ]);

        $verified = $this->service->verifyManually($member);

        self::assertNotNull($verified->email_verified_at);
        self::assertSame(1, ActivityLog::query()
            ->where('action', 'member.email.manually_verified')
            ->where('subject_id', $member->id)
            ->count());
    }

    /** 認証済み会員への再実行は更新も操作履歴追加もしない */
    public function test_already_verified_customer_is_idempotent(): void
    {
        $verifiedAt = now()->subDay();
        $member = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email_verified_at' => $verifiedAt,
        ]);
        $storedVerifiedAt = $member->email_verified_at?->toDateTimeString();

        $verified = $this->service->verifyManually($member);

        self::assertSame(
            $storedVerifiedAt,
            $verified->email_verified_at?->toDateTimeString(),
        );
        self::assertSame(0, ActivityLog::query()
            ->where('action', 'member.email.manually_verified')
            ->count());
    }

    /** 管理ユーザーは対象外 */
    public function test_backend_user_returns_not_found(): void
    {
        $admin = User::factory()->admin()->create(['email_verified_at' => null]);

        $this->expectException(MemberNotFound::class);

        $this->service->verifyManually($admin);
    }

    /** 署名リンクのemail hashが一致すれば会員を認証済みにする */
    public function test_signed_link_verifies_customer(): void
    {
        $member = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email_verified_at' => null,
        ]);

        $verified = $this->service->verifyFromSignedLink(
            $member->id,
            sha1($member->getEmailForVerification()),
        );

        self::assertNotNull($verified->email_verified_at);
    }

    /** 署名リンクのemail hash不一致は専用Domain例外を投げる */
    public function test_signed_link_rejects_invalid_hash(): void
    {
        $member = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email_verified_at' => null,
        ]);

        $this->expectException(InvalidMemberEmailVerificationLink::class);

        $this->service->verifyFromSignedLink($member->id, sha1('wrong@example.com'));
    }

    /** 署名リンクで管理ユーザーを認証しない */
    public function test_signed_link_rejects_backend_user(): void
    {
        $admin = User::factory()->admin()->create(['email_verified_at' => null]);

        $this->expectException(MemberEmailVerificationForbidden::class);

        $this->service->verifyFromSignedLink(
            $admin->id,
            sha1($admin->getEmailForVerification()),
        );
    }

    /** 再送Serviceは未確認会員にだけ確認通知を送る
     *
     * @throws Exception 失敗した場合.
     */
    public function test_resend_service_notifies_unverified_customer(): void
    {
        $member = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email_verified_at' => null,
        ]);
        $notification = $this->app->make(MemberEmailVerificationNotificationService::class);

        $notification->resendToUnverifiedMember($member->email, 'ja');

        Notification::assertSentTo($member, MemberVerifyEmailNotification::class);
    }
}
