<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Services;

use App\Models\User;
use Illuminate\Contracts\Config\Repository;
use Illuminate\Http\Request;

/**
 * Admin API 向けに content audience の MCP OAuth access token を認証する
 *
 * 成功時は scope 一覧を Request 属性へ載せる（強制は McpContentOAuthScopeGuard）
 */
readonly class McpContentOAuthAdminAuthenticator
{
    /**
     * @param McpOAuthResourceTokenValidationService $validation Token 検証
     * @param Repository                             $config     アプリケーション設定
     */
    public function __construct(
        private McpOAuthResourceTokenValidationService $validation,
        private Repository $config,
    ) {}

    /**
     * Bearer が content audience の有効 JWT なら利用者を返す
     *
     * Sanctum PAT や不正 JWT は null（他ガードに委ねる）
     *
     * @param Request $request HTTP リクエスト
     */
    public function userFromRequest(Request $request): ?User
    {
        $accessToken = $request->bearerToken();
        if ($accessToken === null || $accessToken === '' || ! $this->looksLikeJwt($accessToken)) {
            return null;
        }

        return $this->userFromContentAccessToken($request, $accessToken);
    }

    /**
     * Passport JWT（3 セグメント）かどうか
     *
     * @param string $accessToken Bearer 値
     */
    public function looksLikeJwt(string $accessToken): bool
    {
        return substr_count($accessToken, '.') === 2;
    }

    /**
     * content audience の access token から利用者を解決し scope を載せる
     *
     * @param Request $request     HTTP リクエスト
     * @param string  $accessToken Access token JWT
     */
    private function userFromContentAccessToken(Request $request, string $accessToken): ?User
    {
        $resource = (string) $this->config->get('mcp_oauth.resources.content.resource', '');
        if ($resource === '') {
            return null;
        }

        $result = $this->validation->validate($accessToken, $resource);
        if (! $result->active || $result->userId === null || $result->userId === '') {
            return null;
        }

        $user = User::query()->find($result->userId);
        if ($user === null || ! $user->canAccessBackend()) {
            return null;
        }

        $request->attributes->set(McpContentOAuthScopeGuard::ATTR_ACTIVE, true);
        $request->attributes->set(McpContentOAuthScopeGuard::ATTR_SCOPES, $result->scopes);

        return $user;
    }
}
