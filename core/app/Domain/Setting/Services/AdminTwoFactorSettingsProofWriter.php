<?php

declare(strict_types=1);

namespace App\Domain\Setting\Services;

use App\Models\User;

/**
 * 認証設定を変える直前の証明をセッションへ書く
 *
 * コードや秘密鍵は置かない。
 */
final class AdminTwoFactorSettingsProofWriter
{
    /**
     * @param  AdminTwoFactorSettingsVersionService $versions 設定版
     * @param  AdminTwoFactorSettingsProof          $proofs   実際の追加認証時刻
     */
    public function __construct(
        private readonly AdminTwoFactorSettingsVersionService $versions,
        private readonly AdminTwoFactorSettingsProof $proofs,
    ) {}

    /**
     * パスワードと現在の追加認証を確認したことを記録する
     *
     * @param  User    $actor               操作者
     * @param boolean $additionalConfirmed 今回追加認証を行ったか
     */
    public function writeReauth(User $actor, bool $additionalConfirmed = true): void
    {
        $payload = $this->base($actor);
        $now = now()->toAtomString();
        $payload['password_confirmed_at'] = $now;
        $payload['additional_confirmed_at'] = $additionalConfirmed ? $now
            : $this->proofs->additionalConfirmedAt($actor, $this->versions->current())?->toAtomString();
        session()->put(AdminTwoFactorSettingsProof::REAUTH_KEY, $payload);
    }

    /**
     * 変更先の方式を確認した単回証明を書く
     *
     * @param  User        $actor       操作者
     * @param  string      $method      TOTP またはメール
     * @param integer     $challengeId 確認要求
     * @param string|null $confirmedAt 実際の確認日時
     */
    public function writeDestination(User $actor, string $method, int $challengeId, ?string $confirmedAt = null): void
    {
        $payload = $this->base($actor);
        $payload['method'] = $method;
        $payload['confirmed_at'] = $confirmedAt ?? now()->toAtomString();
        $payload['challengeId'] = $challengeId;
        session()->put(AdminTwoFactorSettingsProof::DESTINATION_KEY, $payload);
    }

    /**
     * @param  User $actor 操作者
     * @return array{user_id: int, auth_version: int, settings_version: int}
     */
    private function base(User $actor): array
    {
        return [
            'user_id' => $actor->id,
            'auth_version' => (int) $actor->admin_auth_version,
            'settings_version' => $this->versions->current(),
        ];
    }
}
