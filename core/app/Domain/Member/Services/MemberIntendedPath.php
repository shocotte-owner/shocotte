<?php

declare(strict_types=1);

namespace App\Domain\Member\Services;

use App\Support\SafeSameSitePath;
use Illuminate\Http\Request;

/**
 * 会員登録前の戻り先。セッションに持ち、確認後のログイン URL へ載せ替える
 */
final class MemberIntendedPath
{
    public const string SESSION_KEY = 'member.intended_path';

    /** @var list<string> */
    private const array GUEST_AUTH_PATHS = [
        '/member/login',
        '/member/register',
        '/member/forgot-password',
        '/member/reset-password',
    ];

    /**
     * 同一サイトの戻り先だけセッションへ残す
     *
     * @param mixed   $raw     登録リクエストの redirect
     * @param Request $request HTTP リクエスト
     */
    public function remember(mixed $raw, Request $request): void
    {
        $path = $this->sanitize($raw);
        if (! $request->hasSession()) {
            return;
        }

        if ($path === null) {
            $request->session()->forget(self::SESSION_KEY);

            return;
        }

        $request->session()->put(self::SESSION_KEY, $path);
    }

    /**
     * 戻り先を取り出してセッションから消す（ログイン URL へ載せ替える）
     *
     * @param  Request $request HTTP リクエスト
     */
    public function pull(Request $request): ?string
    {
        if (! $request->hasSession()) {
            return null;
        }

        return $this->sanitize($request->session()->pull(self::SESSION_KEY));
    }

    /**
     * 同一サイトかつ会員ゲスト画面ではない path
     *
     * @param mixed $raw 生の値
     */
    private function sanitize(mixed $raw): ?string
    {
        $path = SafeSameSitePath::tryFrom($raw);
        if ($path === null) {
            return null;
        }

        $offset = strcspn($path, '?#');
        $pathname = $offset === strlen($path) ? $path : substr($path, 0, $offset);
        if (in_array($pathname, self::GUEST_AUTH_PATHS, true)) {
            return null;
        }

        return $path;
    }
}
