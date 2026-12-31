<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Services;

use DateInterval;
use DateMalformedIntervalStringException;
use Illuminate\Contracts\Config\Repository;
use Illuminate\Contracts\Encryption\Encrypter;
use Laravel\Passport\Bridge\ClientRepository;
use Laravel\Passport\Bridge\ScopeRepository;
use Laravel\Passport\Passport;
use League\OAuth2\Server\AuthorizationServer;
use League\OAuth2\Server\CryptKey;

/**
 * Authorization Code と refresh だけを許可する MCP 認可サーバー
 */
class McpOAuthAuthorizationServer extends AuthorizationServer
{
    /**
     * @param ClientRepository         $clients       Client repository
     * @param McpAccessTokenRepository $accessTokens  Access token repository
     * @param ScopeRepository          $scopes        Scope repository
     * @param Encrypter                $encrypter     Laravel encrypter
     * @param Repository               $config        アプリケーション設定
     * @param McpOAuthEnabledGrants    $enabledGrants 許可 grant の登録
     *
     * @throws DateMalformedIntervalStringException TTL 文字列が不正な場合
     */
    public function __construct(
        ClientRepository $clients,
        McpAccessTokenRepository $accessTokens,
        ScopeRepository $scopes,
        Encrypter $encrypter,
        Repository $config,
        McpOAuthEnabledGrants $enabledGrants,
    ) {
        parent::__construct(
            $clients,
            $accessTokens,
            $scopes,
            $this->privateKey($config),
            Passport::tokenEncryptionKey($encrypter),
        );
        $this->revokeRefreshTokens(true);
        $enabledGrants->register($this, $this->accessTokenTtl($config));
    }

    /**
     * Access token TTL を返す
     *
     * @param Repository $config アプリケーション設定
     *
     * @throws DateMalformedIntervalStringException TTL 文字列が不正な場合
     */
    private function accessTokenTtl(Repository $config): DateInterval
    {
        return new DateInterval(
            'PT'.max(1, (int) $config->get('mcp_oauth.accessTokenMinutes', 10)).'M',
        );
    }

    /**
     * Passport private key を返す
     *
     * @param Repository $config アプリケーション設定
     */
    private function privateKey(Repository $config): CryptKey
    {
        $key = str_replace('\\n', "\n", (string) $config->get('passport.private_key', ''));
        if ($key === '') {
            $key = 'file://'.Passport::keyPath('oauth-private.key');
        }

        return new CryptKey($key, null, Passport::$validateKeyPermissions);
    }
}
