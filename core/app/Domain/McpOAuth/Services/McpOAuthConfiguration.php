<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Services;

use Illuminate\Contracts\Config\Repository;

/**
 * MCP OAuth の認可サーバー、resource、scope 定義を提供する
 */
readonly class McpOAuthConfiguration
{
    /**
     * @param Repository $config アプリケーション設定
     */
    public function __construct(private Repository $config) {}

    /**
     * RFC 8414 認可サーバー metadata を返す
     *
     * @return array<string, bool|string|list<string>>
     */
    public function authorizationServerMetadata(): array
    {
        return [
            'issuer' => (string) $this->config->get('mcp_oauth.issuer'),
            'authorization_endpoint' => (string) $this->config->get('mcp_oauth.authorizationEndpoint'),
            'token_endpoint' => (string) $this->config->get('mcp_oauth.tokenEndpoint'),
            'revocation_endpoint' => (string) $this->config->get('mcp_oauth.revocationEndpoint'),
            'response_types_supported' => ['code'],
            'grant_types_supported' => ['authorization_code', 'refresh_token'],
            'token_endpoint_auth_methods_supported' => ['none'],
            'revocation_endpoint_auth_methods_supported' => ['none'],
            'scopes_supported' => array_keys($this->scopes()),
            'code_challenge_methods_supported' => ['S256'],
            'resource_indicators_supported' => true,
            'authorization_response_iss_parameter_supported' => true,
        ];
    }

    /**
     * OAuth scope と同意画面用説明を返す
     *
     * @return array<string, string>
     */
    public function scopes(): array
    {
        /** @var array<string, string> $scopes */
        $scopes = $this->config->get('mcp_oauth.scopes', []);

        return $scopes;
    }

    /**
     * MCP ごとの canonical resource と許可 scope を返す
     *
     * @return array<string, array{resource: string, scopes: list<string>}>
     */
    public function resources(): array
    {
        /** @var array<string, array{resource: string, scopes: list<string>}> $resources */
        $resources = $this->config->get('mcp_oauth.resources', []);

        return $resources;
    }

    /**
     * 事前登録する public client 定義を返す
     *
     * @return array<string, array{
     *     id: string,
     *     name: string,
     *     redirectUris: list<string>,
     *     grantTypes: list<string>
     * }>
     */
    public function publicClients(): array
    {
        /** @var array<string, array{
         *     id: string,
         *     name: string,
         *     redirectUris: list<string>,
         *     grantTypes: list<string>
         * }> $clients
         */
        $clients = $this->config->get('mcp_oauth.clients', []);

        return $clients;
    }
}
