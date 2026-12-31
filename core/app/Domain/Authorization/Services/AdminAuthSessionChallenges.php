<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Setting\Services\AdminTwoFactorSettingsVersionService;
use App\Models\AdminAuthChallenge;
use App\Models\User;

/** 認証設定の確認要求を本人・ブラウザー・期限に結び付ける */
final readonly class AdminAuthSessionChallenges
{
    /**
     * @param AdminTwoFactorSettingsVersionService $versions 設定版
     * @param AdminAuthCodeMac                     $codeMac  メールコードの鍵
     */
    public function __construct(private AdminTwoFactorSettingsVersionService $versions, private AdminAuthCodeMac $codeMac) {}

    /**
     * 同じブラウザーの旧要求を失効して確認を始める
     *
     * @param User                   $actor      操作者
     * @param AdminAuthChallengeType $type       用途
     * @param string                 $sessionKey 保持するキー
     * @param integer                $ttl        有効秒数
     * @param string|null            $secret     準備中の秘密鍵
     */
    public function create(User $actor, AdminAuthChallengeType $type, string $sessionKey, int $ttl, ?string $secret = null): AdminAuthChallenge
    {
        AdminAuthChallenge::query()->where('user_id', $actor->id)->where('type', $type)
            ->where('session_id', session()->getId())->whereNull('consumed_at')->update(['consumed_at' => now()]);
        $challenge = AdminAuthChallenge::query()->create([
            'user_id' => $actor->id,
            'type' => $type,
            'session_id' => session()->getId(),
            'admin_auth_version' => (int) $actor->admin_auth_version,
            'settings_version' => $this->versions->current(),
            'credentials_fingerprint' => hash('sha256', (string) $actor->getAuthPassword()),
            'destination_hash' => hash('sha256', mb_strtolower(trim($actor->email))),
            'expires_at' => now()->addSeconds($ttl),
            'pending_secret' => $secret,
        ]);
        session()->put($sessionKey, $challenge->id);

        return $challenge;
    }

    /**
     * 現在の本人と同じ条件の未使用要求だけをロックして読む
     *
     * @param User                   $actor      操作者
     * @param string                 $sessionKey セッション上のキー
     * @param AdminAuthChallengeType $type       用途
     */
    public function open(User $actor, string $sessionKey, AdminAuthChallengeType $type): ?AdminAuthChallenge
    {
        $id = session($sessionKey);
        if (! is_int($id)) {
            return null;
        }

        return AdminAuthChallenge::query()->whereKey($id)->where('user_id', $actor->id)
            ->where('type', $type)->where('session_id', session()->getId())
            ->where('admin_auth_version', (int) $actor->admin_auth_version)
            ->where('settings_version', $this->versions->current())
            ->where('credentials_fingerprint', hash('sha256', (string) $actor->getAuthPassword()))
            ->where('destination_hash', hash('sha256', mb_strtolower(trim($actor->email))))
            ->where('expires_at', '>', now())->whereNull('consumed_at')->lockForUpdate()->first();
    }

    /**
     * メールコードの有効時間と鍵を照合する
     *
     * @param AdminAuthChallenge $challenge 要求
     */
    public function emailFresh(AdminAuthChallenge $challenge): bool
    {
        return $challenge->hmac_key_id === $this->codeMac->keyId()
            && $challenge->last_sent_at !== null
            && $challenge->last_sent_at->greaterThan(now()->subSeconds((int) config('shocotte.admin_two_factor.email.code_ttl_seconds')));
    }

    /**
     * 誤コードの累積回数が上限に達した要求を失効する
     *
     * @param AdminAuthChallenge $challenge 要求
     */
    public function reject(AdminAuthChallenge $challenge): void
    {
        $failures = $challenge->failed_attempts + 1;
        $challenge->forceFill([
            'failed_attempts' => $failures,
            'consumed_at' => $failures >= (int) config('shocotte.admin_two_factor.email.max_failures') ? now() : null,
        ])->save();
    }
}
