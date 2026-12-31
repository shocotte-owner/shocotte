<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Actions;

use App\Domain\McpOAuth\Services\McpOAuthConfiguration;

/**
 * MCP OAuth 認可サーバー metadata の取得を編成する
 */
readonly class ReadAuthorizationServerMetadata
{
    /**
     * @param McpOAuthConfiguration $configuration OAuth 構成
     */
    public function __construct(private McpOAuthConfiguration $configuration) {}

    /**
     * 認可サーバー metadata を返す
     *
     * @return array<string, bool|string|list<string>>
     */
    public function handle(): array
    {
        return $this->configuration->authorizationServerMetadata();
    }
}
