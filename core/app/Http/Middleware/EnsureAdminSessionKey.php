<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Domain\Authorization\Dto\AdminSessionAuthProof;
use App\Domain\Authorization\Services\AdminSessionAuthGuard;
use App\Domain\Authorization\Services\AdminSingleSessionService;
use App\Domain\Authorization\Services\WebAuthenticationService;
use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

/**
 * 管理ログインの有効キーと、二段階認証が ON のときの完了証明を検査する
 *
 * 個人アクセストークン（Bearer）と MCP OAuth access token（JWT）のときはセッションキーを見ない
 */
class EnsureAdminSessionKey
{
    /**
     * @param  AdminSingleSessionService $singleSession     キー照合
     * @param  AdminSessionAuthGuard     $sessionAuth       完了証明
     * @param  WebAuthenticationService  $webAuthentication ガード解除
     */
    public function __construct(
        private AdminSingleSessionService $singleSession,
        private AdminSessionAuthGuard $sessionAuth,
        private WebAuthenticationService $webAuthentication,
    ) {}

    /**
     * @param  Request $request HTTP リクエスト
     * @param  Closure $next    次のミドルウェア
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if (! $user instanceof User || ! $user->canAccessBackend()) {
            return $next($request);
        }

        if ($user->currentAccessToken() instanceof PersonalAccessToken) {
            return $next($request);
        }

        if ($this->isMcpOAuthJwtBearer($request)) {
            return $next($request);
        }

        if (! $request->hasSession()) {
            return $next($request);
        }

        $sessionKey = $request->session()->get('admin.session_key');
        $proof = $request->session()->get(AdminSessionAuthProof::SESSION_KEY);
        if (
            $this->singleSession->matches($user, $sessionKey)
            && $this->sessionAuth->allows($user, $sessionKey, $proof)
        ) {
            $this->singleSession->touch($user);

            return $next($request);
        }

        $this->webAuthentication->logout();
        $request->session()->forget(AdminSessionAuthProof::SESSION_KEY);
        $request->setUserResolver(static fn () => null);

        return $next($request);
    }

    /**
     * MCP OAuth の Passport JWT Bearer か
     *
     * @param Request $request HTTP リクエスト
     */
    private function isMcpOAuthJwtBearer(Request $request): bool
    {
        $token = $request->bearerToken();

        return is_string($token) && substr_count($token, '.') === 2;
    }
}
