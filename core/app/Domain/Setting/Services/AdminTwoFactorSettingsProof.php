<?php

declare(strict_types=1);

namespace App\Domain\Setting\Services;

use App\Domain\Authorization\Dto\AdminSessionAuthProof;
use App\Domain\Authorization\Enums\AdminSessionAuthCondition;
use App\Domain\Authorization\Services\AdminTwoFactorRequirement;
use App\Models\User;
use Carbon\Exceptions\InvalidFormatException;
use Illuminate\Support\Carbon;

/**
 * 認証設定を変える直前の再認証と変更先確認
 *
 * セッション上の 5 分証明だけを見る。コードや秘密鍵は置かない。
 */
final class AdminTwoFactorSettingsProof
{
    /** パスワードと、必要なときの現在の追加認証 */
    public const string REAUTH_KEY = 'admin.two_factor_reauth';

    /** 変更先の方式を確認した単回証明 */
    public const string DESTINATION_KEY = 'admin.two_factor_destination';

    /**
     * @param  AdminTwoFactorRequirement $requirement 現在の要求条件
     */
    public function __construct(
        private readonly AdminTwoFactorRequirement $requirement,
    ) {}

    /**
     * 現在のパスワード確認が、このユーザーと設定版に結び付いているか
     *
     * @param  User    $actor   操作者
     * @param  integer $version 保存前の設定版
     */
    public function passwordFresh(User $actor, int $version): bool
    {
        $payload = $this->payload(self::REAUTH_KEY);

        return $this->bound($payload, $actor, $version)
            && $this->within($payload['password_confirmed_at'] ?? null);
    }

    /**
     * 二段階認証が ON のとき、現在の追加認証が新しいか
     *
     * OFF のときはパスワード確認だけで足りる。ログイン完了証明も使える。
     *
     * @param  User    $actor   操作者
     * @param  integer $version 保存前の設定版
     */
    public function additionalFresh(User $actor, int $version): bool
    {
        return ! $this->requirement->enabled()
            || $this->requirement->expectedCondition($actor) === AdminSessionAuthCondition::SuperuserEnvironment
            || $this->additionalConfirmedAt($actor, $version) !== null;
    }

    /**
     * 実際に追加認証を完了した有効な時刻を返す
     *
     * @param User    $actor   操作者
     * @param integer $version 設定版
     */
    public function additionalConfirmedAt(User $actor, int $version): ?Carbon
    {
        $payload = $this->payload(self::REAUTH_KEY);
        if ($this->bound($payload, $actor, $version) && $this->within($payload['additional_confirmed_at'] ?? null)) {
            return Carbon::parse($payload['additional_confirmed_at']);
        }

        $proof = AdminSessionAuthProof::fromSession(session(AdminSessionAuthProof::SESSION_KEY));
        if ($proof === null || $proof->userId !== $actor->id || $proof->authVersion !== $actor->admin_auth_version) {
            return null;
        }

        return $proof->settingsVersion === $version
            && $proof->condition === $this->requirement->expectedCondition($actor)
            && $this->within($proof->confirmedAt->toAtomString()) ? $proof->confirmedAt : null;
    }

    /**
     * 変更先の方式確認が、保存しようとしている方式と一致するか
     *
     * @param  User    $actor   操作者
     * @param  integer $version 保存前の設定版
     * @param  string  $method  保存する方式
     */
    public function destinationFresh(User $actor, int $version, string $method): bool
    {
        $payload = $this->payload(self::DESTINATION_KEY);

        return $this->bound($payload, $actor, $version)
            && ($payload['method'] ?? null) === $method
            && $this->within($payload['confirmed_at'] ?? null);
    }

    /**
     * @param  string $key セッションキー
     * @return array<string, mixed>
     */
    private function payload(string $key): array
    {
        $payload = session($key);

        return is_array($payload) ? $payload : [];
    }

    /**
     * 操作者・認証世代・設定版が一致するか
     *
     * @param  array<string, mixed> $payload セッション上の証明
     * @param  User                 $actor   操作者
     * @param  integer              $version 保存前の設定版
     */
    private function bound(array $payload, User $actor, int $version): bool
    {
        return ($payload['user_id'] ?? null) === $actor->id
            && (int) ($payload['auth_version'] ?? 0) === (int) $actor->admin_auth_version
            && ($payload['settings_version'] ?? null) === $version;
    }

    /**
     * 証明の時刻が有効期限内か
     *
     * @param  mixed $value 確認時刻
     */
    private function within(mixed $value): bool
    {
        if (! is_string($value) || $value === '') {
            return false;
        }

        try {
            $confirmedAt = Carbon::parse($value);
        } catch (InvalidFormatException) {
            return false;
        }

        $ttl = max(1, (int) config('shocotte.admin_two_factor.proof_ttl_seconds'));

        return $confirmedAt->lessThanOrEqualTo(now())
            && $confirmedAt->greaterThan(now()->subSeconds($ttl));
    }
}
