<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Models\User;
use Illuminate\Cache\RateLimiter;
use Illuminate\Support\Facades\Cache;

/** 本人用操作の試行数を共有キャッシュで制限する */
final readonly class AdminSecurityLimiter
{
    /**
     * @param AdminLoginEmailGuard $guard 管理認証の IP 制限
     */
    public function __construct(private AdminLoginEmailGuard $guard) {}

    /**
     * @param User        $actor    本人
     * @param string|null $clientIp 接続元
     * @param boolean     $password パスワード確認の操作か
     */
    public function allow(User $actor, ?string $clientIp, bool $password): bool
    {
        $limiter = new RateLimiter(Cache::store('database'));
        if (! $this->guard->allowIp($clientIp) || $limiter->tooManyAttempts('admin-login-verify-user:'.$actor->id, (int) config('shocotte.admin_two_factor.user_failure_limit'))) {
            return false;
        }
        if (! $password) {
            return true;
        }
        $ip = $clientIp ?: 'unknown';
        $keys = ['admin-security-password:'.$actor->id.'|'.$ip, 'admin-security-password-ip:'.$ip];
        $limits = [(int) config('shocotte.admin_two_factor.password_attempts_per_identifier'), (int) config('shocotte.admin_two_factor.password_attempts_per_ip')];
        foreach ($keys as $index => $key) {
            if ($limiter->tooManyAttempts($key, $limits[$index])) {
                return false;
            }
        }
        foreach ($keys as $key) {
            $limiter->hit($key, (int) config('shocotte.admin_two_factor.password_attempts_per_ip_decay_seconds'));
        }

        return true;
    }

    /**
     * @param User $actor 本人
     */
    public function fail(User $actor): void
    {
        (new RateLimiter(Cache::store('database')))->hit('admin-login-verify-user:'.$actor->id, (int) config('shocotte.admin_two_factor.user_failure_decay_seconds'));
    }
}
