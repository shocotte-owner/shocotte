<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Services;

use DateInterval;
use DateMalformedIntervalStringException;
use Illuminate\Contracts\Config\Repository;
use Laravel\Passport\Bridge\AuthCodeRepository;
use League\OAuth2\Server\AuthorizationServer;

/**
 * MCP で許可する grant を認可サーバーへ登録する
 */
readonly class McpOAuthEnabledGrants
{
    /**
     * @param AuthCodeRepository        $authCodes     Authorization code repository
     * @param McpRefreshTokenRepository $refreshTokens Refresh token repository
     * @param McpOAuthResourceCatalog   $resources     Resource 定義
     * @param McpOAuthGrantService      $grants        Grant サービス
     * @param McpOAuthGrantContext      $context       発行中 grant
     * @param Repository                $config        アプリケーション設定
     */
    public function __construct(
        private AuthCodeRepository $authCodes,
        private McpRefreshTokenRepository $refreshTokens,
        private McpOAuthResourceCatalog $resources,
        private McpOAuthGrantService $grants,
        private McpOAuthGrantContext $context,
        private Repository $config,
    ) {}

    /**
     * Authorization Code と refresh だけを有効にする
     *
     * @param AuthorizationServer $server         認可サーバー
     * @param DateInterval        $accessTokenTtl Access token 有効期間
     *
     * @throws DateMalformedIntervalStringException TTL 文字列が不正な場合
     */
    public function register(AuthorizationServer $server, DateInterval $accessTokenTtl): void
    {
        $refreshTtl = new DateInterval(
            'P'.max(1, (int) $this->config->get('mcp_oauth.refreshTokenDays', 30)).'D',
        );
        $authCodeGrant = new McpAuthorizationCodeGrant(
            $this->authCodes,
            $this->refreshTokens,
            new DateInterval(
                'PT'.max(1, (int) $this->config->get('mcp_oauth.authorizationCodeMinutes', 10)).'M',
            ),
            $this->resources,
            (string) $this->config->get('mcp_oauth.issuer'),
            $this->grants,
            $this->context,
        );
        $authCodeGrant->setRefreshTokenTTL($refreshTtl);
        $server->enableGrantType($authCodeGrant, $accessTokenTtl);

        $refreshGrant = new McpRefreshTokenGrant(
            $this->refreshTokens,
            $this->resources,
            $this->grants,
            $this->context,
        );
        $refreshGrant->setRefreshTokenTTL($refreshTtl);
        $server->enableGrantType($refreshGrant, $accessTokenTtl);
    }
}
