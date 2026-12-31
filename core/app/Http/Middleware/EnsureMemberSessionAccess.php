<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * 認証済み会員セッションAPIの利用可否をHTTP応答へ変換する
 */
final class EnsureMemberSessionAccess
{
    /**
     * @param  Request $request HTTP リクエスト
     * @param  Closure $next    次のミドルウェア
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user === null) {
            abort(401);
        }

        return $next($request);
    }
}
