<?php

declare(strict_types=1);

namespace App\Domain\Member\Services;

use App\Domain\Member\Exceptions\MemberLoginThrottled;
use Illuminate\Cache\RateLimiter;
use Illuminate\Support\Facades\Cache;

/**
 * 会員ログインの試行回数制限
 * - メールアドレスと IP の組、IP 単独の両方を数える
 * - 成功しても回数は解除しない（管理ログインと同じ数え方）
 */
final readonly class MemberLoginRateLimiter
{
    /**
     * 試行を 1 回数える。上限を超えていれば数えずに例外にする
     *
     * @param  string      $email    入力されたメールアドレス
     * @param  string|null $clientIp クライアント IP
     *
     * @throws MemberLoginThrottled 上限を超えている場合.
     */
    public function attempt(string $email, ?string $clientIp): void
    {
        $limiter = new RateLimiter(Cache::store('database'));
        $ip = $clientIp === null || $clientIp === '' ? 'unknown' : $clientIp;
        $limits = [
            [
                'key' => 'member-login:'.hash('sha256', mb_strtolower(trim($email)).'|'.$ip),
                'max' => (int) config('shocotte.member_login.attempts_per_identifier'),
                'decay' => (int) config('shocotte.member_login.attempts_per_identifier_decay_seconds'),
            ],
            [
                'key' => 'member-login-ip:'.$ip,
                'max' => (int) config('shocotte.member_login.attempts_per_ip'),
                'decay' => (int) config('shocotte.member_login.attempts_per_ip_decay_seconds'),
            ],
        ];

        foreach ($limits as $limit) {
            if ($limiter->tooManyAttempts($limit['key'], $limit['max'])) {
                throw new MemberLoginThrottled(max(1, $limiter->availableIn($limit['key'])));
            }
        }

        foreach ($limits as $limit) {
            $limiter->hit($limit['key'], $limit['decay']);
        }
    }
}
