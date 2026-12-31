<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Services;

use App\Domain\McpOAuth\Dto\OAuthRevocationResult;
use App\Models\OAuthGrant;
use Defuse\Crypto\Crypto;
use Illuminate\Contracts\Encryption\Encrypter;
use Laravel\Passport\ClientRepository;
use Laravel\Passport\Passport;
use Throwable;

/**
 * RFC 7009 token revocation（提示 token の grant 一括失効）
 */
readonly class McpOAuthTokenRevocationService
{
    /**
     * @param McpOAuthGrantService         $grants    Grant サービス
     * @param ClientRepository             $clients   Client repository
     * @param Encrypter                    $encrypter Laravel encrypter
     * @param McpOAuthAccessTokenJwtReader $jwt       Access token JWT 読取
     * @param McpOAuthAuditService         $audit     MCP 監査
     */
    public function __construct(
        private McpOAuthGrantService $grants,
        private ClientRepository $clients,
        private Encrypter $encrypter,
        private McpOAuthAccessTokenJwtReader $jwt,
        private McpOAuthAuditService $audit,
    ) {}

    /**
     * 提示 token が属する grant を失効する
     *
     * @param string|null $token         失効対象 token
     * @param string|null $clientId      Public client 識別子
     * @param string|null $tokenTypeHint Access token または refresh token のヒント
     */
    public function revoke(
        ?string $token,
        ?string $clientId,
        ?string $tokenTypeHint = null,
    ): OAuthRevocationResult {
        if ($token === null || $token === '') {
            return OAuthRevocationResult::invalidRequest('token is required');
        }

        if ($clientId === null || $clientId === '') {
            return OAuthRevocationResult::invalidRequest('client_id is required');
        }

        $client = $this->clients->findActive($clientId);
        if ($client === null) {
            return OAuthRevocationResult::unauthorizedClient('Unknown client');
        }

        $grant = $this->resolveGrant($token, $tokenTypeHint);
        if ($grant === null) {
            return OAuthRevocationResult::ok();
        }

        if ((string) $grant->client_id !== $clientId) {
            return OAuthRevocationResult::unauthorizedClient(
                'Client is not authorized to revoke this token',
            );
        }

        $this->recordRevocationAudit($grant, $clientId);
        $this->grants->revoke($grant->id);

        return OAuthRevocationResult::ok();
    }

    /**
     * Grant 失効を activity_logs へ残す
     *
     * @param OAuthGrant $grant    失効対象 grant
     * @param string     $clientId Client id
     */
    private function recordRevocationAudit(OAuthGrant $grant, string $clientId): void
    {
        $actorId = (int) $grant->user_id;
        if ($actorId < 1) {
            return;
        }

        $scopes = is_array($grant->scopes)
            ? array_values(array_filter(
                $grant->scopes,
                static fn (mixed $scope): bool => is_string($scope) && $scope !== '',
            ))
            : [];

        $this->audit->recordOAuthRevoked(
            $actorId,
            $clientId,
            (string) $grant->id,
            (string) $grant->resource,
            $scopes,
        );
    }

    /**
     * token_type_hint を優先して grant を解決する
     *
     * @param string      $token         提示 token
     * @param string|null $tokenTypeHint ヒント
     */
    private function resolveGrant(string $token, ?string $tokenTypeHint): ?OAuthGrant
    {
        $order = match ($tokenTypeHint) {
            'refresh_token' => ['refresh', 'access'],
            default => ['access', 'refresh'],
        };

        foreach ($order as $kind) {
            $grant = match ($kind) {
                'access' => $this->grantFromAccessToken($token),
                'refresh' => $this->grantFromRefreshToken($token),
            };
            if ($grant !== null) {
                return $grant;
            }
        }

        return null;
    }

    /**
     * Access token JWT から grant を取得する
     *
     * @param string $token Access token JWT
     */
    private function grantFromAccessToken(string $token): ?OAuthGrant
    {
        $accessTokenId = $this->jwt->accessTokenId($token);
        if ($accessTokenId === null) {
            return null;
        }

        return $this->grants->findByAccessTokenId($accessTokenId);
    }

    /**
     * Refresh token から grant を取得する
     *
     * @param string $token 暗号化された refresh token
     */
    private function grantFromRefreshToken(string $token): ?OAuthGrant
    {
        try {
            /** @var array{refresh_token_id?: mixed} $payload */
            $payload = json_decode(
                Crypto::decryptWithPassword($token, Passport::tokenEncryptionKey($this->encrypter)),
                true,
                512,
                JSON_THROW_ON_ERROR,
            );
        } catch (Throwable) {
            return null;
        }

        $refreshTokenId = $payload['refresh_token_id'] ?? null;
        if (! is_string($refreshTokenId) || $refreshTokenId === '') {
            return null;
        }

        return $this->grants->findByRefreshTokenId($refreshTokenId);
    }
}
