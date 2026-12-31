<?php

declare(strict_types=1);

namespace App\Providers;

use App\Domain\McpOAuth\Services\McpContentOAuthAdminAuthenticator;
use App\Domain\McpOAuth\Services\McpOAuthAuthorizationServer;
use App\Domain\McpOAuth\Services\McpOAuthConfiguration;
use App\Domain\McpOAuth\Services\McpOAuthGrantContext;
use DateInterval;
use DateMalformedIntervalStringException;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Contracts\Config\Repository;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Laravel\Passport\Passport;
use League\OAuth2\Server\AuthorizationServer;

/**
 * MCP OAuth 認可サーバーの構成
 */
class McpOAuthServiceProvider extends ServiceProvider
{
    /**
     * Passport の汎用 route と未使用 grant を無効化
     */
    public function register(): void
    {
        Passport::ignoreRoutes();
        Passport::$deviceCodeGrantEnabled = false;
        Passport::$implicitGrantEnabled = false;
        Passport::$passwordGrantEnabled = false;
        Passport::$revokeRefreshTokenAfterUse = true;

        $this->app->scoped(McpOAuthGrantContext::class);
        $this->app->scoped(
            AuthorizationServer::class,
            McpOAuthAuthorizationServer::class,
        );
    }

    /**
     * MCP OAuth scope・回数制限・Admin 用 content JWT ガードを登録する
     *
     * @param McpOAuthConfiguration             $configuration OAuth 構成
     * @param Repository                        $config        アプリケーション設定
     * @param McpContentOAuthAdminAuthenticator $authenticator Content JWT 認証
     *
     * @throws DateMalformedIntervalStringException TTL 文字列が不正な場合
     */
    public function boot(
        McpOAuthConfiguration $configuration,
        Repository $config,
        McpContentOAuthAdminAuthenticator $authenticator,
    ): void {
        Passport::tokensCan($configuration->scopes());
        Passport::tokensExpireIn(new DateInterval(
            'PT'.max(1, (int) $config->get('mcp_oauth.accessTokenMinutes', 10)).'M',
        ));
        Passport::refreshTokensExpireIn(new DateInterval(
            'P'.max(1, (int) $config->get('mcp_oauth.refreshTokenDays', 30)).'D',
        ));

        RateLimiter::for(
            'mcp-oauth-resource-token-validate',
            static function (Request $request) use ($config): Limit {
                $token = $request->bearerToken();
                if (is_string($token) && $token !== '') {
                    $maxAttempts = max(1, (int) $config->get(
                        'mcp_oauth.resourceTokenValidate.perTokenPerMinute',
                        120,
                    ));

                    return Limit::perMinute($maxAttempts)
                        ->by('mcp-validate-token:'.hash('sha256', $token));
                }

                $maxAttempts = max(1, (int) $config->get(
                    'mcp_oauth.resourceTokenValidate.perIpWithoutTokenPerMinute',
                    60,
                ));

                return Limit::perMinute($maxAttempts)
                    ->by('mcp-validate-ip:'.$request->ip());
            },
        );

        Auth::viaRequest(
            'mcp_content_oauth',
            static function (Request $request) use ($authenticator): mixed {
                return $authenticator->userFromRequest($request);
            },
        );
    }
}
