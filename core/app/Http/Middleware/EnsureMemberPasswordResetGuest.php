<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * ログイン済みユーザーによる会員パスワード再設定を拒否する
 */
final class EnsureMemberPasswordResetGuest
{
    /**
     * @param  Request $request   HTTP リクエスト
     * @param  Closure $next      次のミドルウェア
     * @param  string  $operation 処理種別（sendまたはcomplete）
     */
    public function handle(Request $request, Closure $next, string $operation): Response
    {
        if ($request->user() === null) {
            return $next($request);
        }

        $message = $operation === 'send'
            ? __('public.errors.password_reset_while_logged_in_send')
            : __('public.errors.password_reset_while_logged_in_complete');

        abort(403, $message);
    }
}
