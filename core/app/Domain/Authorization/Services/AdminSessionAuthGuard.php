<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\Authorization\Dto\AdminSessionAuthProof;
use App\Models\User;

/**
 * Cookie セッションの管理認証完了証明を、現在の条件と照合する
 *
 * 二段階認証が OFF のときは証明を要求しない。ON のときは有効キー未発行の互換だけでは通さない。
 */
final class AdminSessionAuthGuard
{
    /**
     * @param  AdminTwoFactorRequirement $requirement   現在の要求条件
     * @param  AdminSingleSessionService $singleSession 有効キーの照合
     */
    public function __construct(
        private readonly AdminTwoFactorRequirement $requirement,
        private readonly AdminSingleSessionService $singleSession,
    ) {}

    /**
     * この Cookie セッションを管理 API に通してよいか
     *
     * @param  User  $user         認証中のユーザー
     * @param  mixed $sessionKey   セッション上の管理有効キー
     * @param  mixed $proofPayload セッション上の完了証明
     */
    public function allows(User $user, mixed $sessionKey, mixed $proofPayload): bool
    {
        if (! $this->requirement->enabled()) {
            return true;
        }

        $storedKey = $user->admin_session_key;
        if (! is_string($storedKey) || $storedKey === '') {
            return false;
        }

        if (! $this->singleSession->matches($user, $sessionKey)) {
            return false;
        }

        $proof = AdminSessionAuthProof::fromSession($proofPayload);
        if ($proof === null) {
            return false;
        }

        return $this->proofMatches($user, $proof);
    }

    /**
     * 証明の中身が、今のユーザーと設定に一致するか
     *
     * @param  User                  $user  認証中のユーザー
     * @param  AdminSessionAuthProof $proof セッション上の証明
     */
    private function proofMatches(User $user, AdminSessionAuthProof $proof): bool
    {
        return $proof->userId === $user->id
            && $proof->authVersion === $user->admin_auth_version
            && $proof->settingsVersion === $this->requirement->settingsVersion()
            && $proof->condition === $this->requirement->expectedCondition($user)
            && $user->admin_session_auth_context === $proof->condition->value;
    }
}
