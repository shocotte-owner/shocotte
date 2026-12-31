<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Actions;

use App\Domain\McpOAuth\Dto\OAuthRevocationResult;
use App\Domain\McpOAuth\Services\McpOAuthTokenRevocationService;

/**
 * RFC 7009 token revocation を編成する
 */
readonly class RevokeOAuthToken
{
    /**
     * @param McpOAuthTokenRevocationService $revocation Revocation サービス
     */
    public function __construct(private McpOAuthTokenRevocationService $revocation) {}

    /**
     * 提示 token の grant を失効する
     *
     * @param string|null $token         失効対象 token
     * @param string|null $clientId      Client 識別子
     * @param string|null $tokenTypeHint Token type hint
     */
    public function handle(
        ?string $token,
        ?string $clientId,
        ?string $tokenTypeHint = null,
    ): OAuthRevocationResult {
        return $this->revocation->revoke($token, $clientId, $tokenTypeHint);
    }
}
