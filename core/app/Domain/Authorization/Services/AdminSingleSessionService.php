<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\Authorization\Enums\AdminLoginOutcome;
use App\Domain\Authorization\Enums\AdminSingleSessionPolicy;
use App\Models\User;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Random\RandomException;

/**
 * 管理ログインの同時セッション制御（キーの発行・照合・解除）
 */
final class AdminSingleSessionService
{
    /**
     * @param WebAuthenticationService  $webAuthentication 他端末の remember 切断
     * @param AdminTwoFactorRequirement $requirement       現在の認証条件
     */
    public function __construct(
        private WebAuthenticationService $webAuthentication,
        private AdminTwoFactorRequirement $requirement,
    ) {}

    /** 現在の方針 */
    public function policy(): AdminSingleSessionPolicy
    {
        return AdminSingleSessionPolicy::fromConfig();
    }

    /**
     * 別セッションが有効か（同一セッションのキー一致は対象外）
     *
     * 最終アクセスがセッション寿命内のときだけログイン中とみなす。ドライバは見ない
     *
     * @param  User        $user              対象
     * @param  string|null $currentSessionKey 今回のセッションに載っているキー
     */
    public function hasOtherActiveSession(User $user, ?string $currentSessionKey): bool
    {
        $stored = $user->admin_session_key;
        if (! is_string($stored) || $stored === '' || $stored === $currentSessionKey) {
            return false;
        }
        $seenAt = $user->admin_session_seen_at;
        $lifetimeMinutes = max(0, (int) config('session.lifetime'));
        if (! $seenAt instanceof Carbon || ! $seenAt->greaterThanOrEqualTo(now()->subMinutes($lifetimeMinutes))) {
            return false;
        }
        if (! $this->requirement->enabled()) {
            return true;
        }
        $context = $user->admin_session_auth_context;

        return is_string($context)
            && $context !== ''
            && $context === $this->requirement->expectedCondition($user)->value;
    }

    /**
     * 追加認証の完了前に同時ログインを判定する
     *
     * 以前のセッションを切る方針では、平文パスワードなしで remember token を更新する。
     * 拒む方針で、現在の認証条件と一致する他セッションがあるときはログインしない。
     *
     * @param  User        $user              行ロック済みの対象
     * @param  string|null $currentSessionKey 今回のセッションに載っているキー
     */
    public function prepareLogin(User $user, ?string $currentSessionKey): ?AdminLoginOutcome
    {
        if ($this->policy() === AdminSingleSessionPolicy::RejectNew) {
            if ($this->hasOtherActiveSession($user, $currentSessionKey)) {
                return AdminLoginOutcome::AlreadyLoggedIn;
            }

            return null;
        }

        $user->forceFill(['remember_token' => Str::random(60)])->save();

        return null;
    }

    /**
     * セッションのキーが現在の有効キーと一致するか
     *
     * 未発行（null）はデプロイ直後の既存セッションを切らない
     *
     * @param  User  $user       対象
     * @param  mixed $sessionKey セッション上の値
     */
    public function matches(User $user, mixed $sessionKey): bool
    {
        $stored = $user->admin_session_key;
        if (! is_string($stored) || $stored === '') {
            return true;
        }

        return is_string($sessionKey)
            && $sessionKey !== ''
            && hash_equals($stored, $sessionKey);
    }

    /**
     * 新しい有効キーを保存して返す
     *
     * @param User $user 対象
     *
     * @throws RandomException セッションキー用乱数が生成できない
     */
    public function issueKey(User $user): string
    {
        $key = bin2hex(random_bytes(16));
        $user->forceFill([
            'admin_session_key' => $key,
            'admin_session_seen_at' => now(),
        ])->save();

        return $key;
    }

    /**
     * 管理リクエストのたびに最終アクセスを更新する
     *
     * キー未発行の既存セッションは対象外
     *
     * @param User $user 対象
     */
    public function touch(User $user): void
    {
        if (! is_string($user->admin_session_key) || $user->admin_session_key === '') {
            return;
        }

        User::withoutTimestamps(function () use ($user): void {
            $user->forceFill(['admin_session_seen_at' => now()])->save();
        });
    }

    /**
     * 有効キーを捨てる
     *
     * @param  User $user 対象
     */
    public function clear(User $user): void
    {
        if ($user->admin_session_key === null && $user->admin_session_seen_at === null) {
            return;
        }

        $user->forceFill([
            'admin_session_key' => null,
            'admin_session_seen_at' => null,
        ])->save();
    }

    /**
     * 他端末の remember を切る
     *
     * @param string $password 今回通ったパスワード
     *
     * @throws AuthenticationException パスワードが現ユーザーと一致しない
     */
    public function invalidateOtherDevices(string $password): void
    {
        $this->webAuthentication->logoutOtherDevices($password);
    }
}
