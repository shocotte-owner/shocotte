<?php

declare(strict_types=1);

namespace App\Domain\Member\Policies;

use App\Domain\Setting\Services\SettingReadService;
use App\Enums\MemberEmailVerificationSettingKey;
use App\Models\User;

/**
 * 会員メールアドレス確認の有効判定
 */
final readonly class MemberEmailVerification
{
    /**
     * @param  SettingReadService $settingRead 設定読取
     */
    public function __construct(private SettingReadService $settingRead) {}

    /** サイト設定で確認が ON か */
    public function isEnabled(): bool
    {
        return $this->settingRead->value(
            MemberEmailVerificationSettingKey::Enabled->value,
            MemberEmailVerificationSettingKey::Enabled->configuredDefault(),
        ) === '1';
    }

    /**
     * 確認必須で未確認の会員か（ログインゲート用）
     *
     * @param  User $user 対象ユーザー
     */
    public function blocksLogin(User $user): bool
    {
        if (! $this->isEnabled()) {
            return false;
        }

        if ($user->canAccessBackend()) {
            return false;
        }

        return $user->email_verified_at === null;
    }
}
