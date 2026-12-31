<?php

declare(strict_types=1);

namespace App\Domain\Member\Builders;

use App\Support\SafeSameSitePath;

/**
 * 公開サイトの会員ログイン URL
 */
final class MemberLoginFrontUrl
{
    /**
     * メール確認後のログイン画面。戻り先があるときだけ redirect を付ける
     *
     * @param boolean     $verified 確認できたか
     * @param string|null $redirect 同一サイトの戻り先
     */
    public static function afterEmailVerification(bool $verified, ?string $redirect): string
    {
        $front = rtrim((string) config('shocotte.front_url', 'http://127.0.0.1:3000'), '/');
        $query = ['verified' => $verified ? '1' : '0'];
        $safe = SafeSameSitePath::tryFrom($redirect);
        if ($safe !== null) {
            $query['redirect'] = $safe;
        }

        return $front.'/member/login?'.http_build_query($query, '', '&', PHP_QUERY_RFC3986);
    }
}
