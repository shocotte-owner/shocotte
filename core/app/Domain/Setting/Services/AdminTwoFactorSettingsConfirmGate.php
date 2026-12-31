<?php

declare(strict_types=1);

namespace App\Domain\Setting\Services;

use App\Models\User;
use Illuminate\Cache\RateLimiter;
use Illuminate\Support\Facades\Cache;

/**
 * 変更先確認の前に、再認証と IP 制限を見る
 */
final readonly class AdminTwoFactorSettingsConfirmGate
{
    /**
     * @param  AdminTwoFactorSettingsProof          $proofs   再認証
     * @param  AdminTwoFactorSettingsVersionService $versions 設定版
     */
    public function __construct(
        private AdminTwoFactorSettingsProof $proofs,
        private AdminTwoFactorSettingsVersionService $versions,
    ) {}

    /**
     * 進めてよいときは null。拒否理由の status を返す
     *
     * @param  User        $actor    操作者
     * @param  string|null $clientIp クライアント IP
     */
    public function blocked(User $actor, ?string $clientIp): ?string
    {
        $version = $this->versions->current();
        if (! $this->proofs->passwordFresh($actor, $version) || ! $this->proofs->additionalFresh($actor, $version)) {
            return 'reauthRequired';
        }
        if (! $this->allowIp($clientIp)) {
            return 'tooManyAttempts';
        }

        return null;
    }

    /**
     * @param  string|null $clientIp クライアント IP
     */
    private function allowIp(?string $clientIp): bool
    {
        $limiter = new RateLimiter(Cache::store('database'));
        $ip = $clientIp === null || $clientIp === '' ? 'unknown' : $clientIp;
        $key = 'admin-login-verify-ip:'.$ip;
        $max = (int) config('shocotte.admin_two_factor.verify_attempts_per_ip');
        if ($limiter->tooManyAttempts($key, $max)) {
            return false;
        }
        $limiter->hit($key, (int) config('shocotte.admin_two_factor.verify_attempts_per_ip_decay_seconds'));

        return true;
    }
}
