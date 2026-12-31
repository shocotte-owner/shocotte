<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;

/**
 * Next.js リバースプロキシ経由でも Sanctum の Cookie セッションを開始する
 *
 * EnsureFrontendRequestsAreStateful は Origin/Referer が stateful ドメインと
 * 一致するときだけ StartSession を載せる。Next の rewrite プロキシでは
 * それらが Laravel まで届かないことがあり、ログイン POST で
 * 「Session store not set on request」→ 管理画面へ遷移できない原因になる
 */
class EnsureShocotteFrontendRequestsAreStateful extends EnsureFrontendRequestsAreStateful
{
    /**
     * Cookie 認証が必要な API は stateful 扱いにする
     *
     * Bearer の管理 API（コンテンツ MCP の OAuth 転送を含む）は
     * Cookie セッション用 CSRF の対象にしない
     *
     * @param mixed $request HTTP リクエスト
     */
    public static function fromFrontend(mixed $request): bool
    {
        if ($request instanceof Request && self::authenticatesWithBearer($request)) {
            return false;
        }

        if (parent::fromFrontend($request)) {
            return true;
        }

        return self::usesCookieAuthentication($request);
    }

    /**
     * Authorization が空でない Bearer か
     *
     * @param Request $request HTTP リクエスト
     */
    protected static function authenticatesWithBearer(Request $request): bool
    {
        $token = $request->bearerToken();

        return is_string($token) && $token !== '';
    }

    /**
     * Cookie 認証利用判定
     *
     * @param Request $request HTTP リクエスト
     */
    protected static function usesCookieAuthentication(Request $request): bool
    {
        return $request->is(
            'api/admin/login',
            'api/member/login',
            'api/member/register',
            'api/member/email/verify/*',
            'api/member/password-reset',
            'api/member/password-reset/complete',
            'api/member/email/verification-notification',
            'api/member/profile',
            'api/member/password',
            'api/member/login-history',
            'api/member/registration-legal-consent',
            'api/member/withdraw',
            'api/public/ec/cart',
            'api/public/ec/cart/*',
            'api/public/ec/checkout',
            'api/public/ec/orders',
            'api/auth/*',
            'api/oauth/*',
            'api/admin/*',
            'sanctum/*',
            'storage/*',
        );
    }
}
