<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * 管理 API グループのアクセス権限チェック
 *
 * ability 単位の認可より前段で、そもそもバックエンドに入れるロールかを判定する
 * 会員（カスタマー）が有効なセッションを持っていても管理 API には入れない
 */
class EnsureBackendAccess
{
    /**
     * リクエスト処理
     *
     * @param  Request $request HTTP リクエスト
     * @param  Closure $next    次のミドルウェア
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(401, __('admin.errors.unauthenticated'));
        }

        if (! $user->canAccessBackend()) {
            abort(403, __('admin.errors.backend_forbidden'));
        }

        return $next($request);
    }
}
