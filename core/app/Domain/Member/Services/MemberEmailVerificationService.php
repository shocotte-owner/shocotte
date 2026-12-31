<?php

declare(strict_types=1);

namespace App\Domain\Member\Services;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Member\Exceptions\InvalidMemberEmailVerificationLink;
use App\Domain\Member\Exceptions\MemberEmailVerificationForbidden;
use App\Domain\Member\Exceptions\MemberNotFound;
use App\Models\User;

/**
 * 会員メールアドレス確認の管理操作
 */
final readonly class MemberEmailVerificationService
{
    /**
     * @param  ActivityLogWriteService $activityLogWrite 操作履歴書き込み
     */
    public function __construct(
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * 有効な会員を手動で認証済みにする
     *
     * 既に認証済みの場合は更新・操作履歴追加を行わない
     *
     * @param  User $user 対象会員
     */
    public function verifyManually(User $user): User
    {
        if (! $user->isCustomer() || $user->trashed()) {
            throw new MemberNotFound;
        }

        if ($user->hasVerifiedEmail()) {
            return $user;
        }

        $user->markEmailAsVerified();
        $this->activityLogWrite->log('member.email.manually_verified', $user);

        return $user->refresh();
    }

    /**
     * 署名検証済みリンクのIDとemail hashから会員を認証済みにする
     *
     * @param  integer $id   ユーザーID
     * @param  string  $hash Sha1(email)
     *
     * @throws InvalidMemberEmailVerificationLink Email hashが一致しない場合.
     * @throws MemberEmailVerificationForbidden   会員以外の場合.
     */
    public function verifyFromSignedLink(int $id, string $hash): User
    {
        $user = User::query()->findOrFail($id);
        if (! $user->isCustomer()) {
            throw new MemberEmailVerificationForbidden;
        }

        if (! hash_equals(sha1($user->getEmailForVerification()), $hash)) {
            throw new InvalidMemberEmailVerificationLink;
        }

        if (! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
        }

        return $user->refresh();
    }
}
