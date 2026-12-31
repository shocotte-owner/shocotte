<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Services;

use App\Models\OAuthGrant;
use DateInterval;
use Exception;
use League\OAuth2\Server\Exception\OAuthServerException;
use League\OAuth2\Server\Grant\RefreshTokenGrant;
use League\OAuth2\Server\Repositories\RefreshTokenRepositoryInterface;
use League\OAuth2\Server\ResponseTypes\ResponseTypeInterface;
use Psr\Http\Message\ServerRequestInterface;
use Throwable;

/**
 * resource 必須・grant 絶対期限・再利用一括失効を持つ refresh grant
 */
class McpRefreshTokenGrant extends RefreshTokenGrant
{
    /**
     * @param RefreshTokenRepositoryInterface $refreshTokenRepository Refresh token repository
     * @param McpOAuthResourceCatalog         $resources              Resource 定義
     * @param McpOAuthGrantService            $grants                 Grant サービス
     * @param McpOAuthGrantContext            $context                発行中 grant
     */
    public function __construct(
        RefreshTokenRepositoryInterface $refreshTokenRepository,
        private readonly McpOAuthResourceCatalog $resources,
        private readonly McpOAuthGrantService $grants,
        private readonly McpOAuthGrantContext $context,
    ) {
        parent::__construct($refreshTokenRepository);
    }

    /**
     * Refresh token の resource・grant 絶対期限を検証して token を発行する
     *
     * @param ServerRequestInterface $request        Token 要求
     * @param ResponseTypeInterface  $responseType   Token 応答
     * @param DateInterval           $accessTokenTTL Access token 有効期間
     *
     * @throws OAuthServerException|Throwable Refresh token 要求が契約を満たさない場合
     */
    public function respondToAccessTokenRequest(
        ServerRequestInterface $request,
        ResponseTypeInterface $responseType,
        DateInterval $accessTokenTTL,
    ): ResponseTypeInterface {
        $resource = $this->getRequestParameter('resource', $request);
        if ($resource === null) {
            throw OAuthServerException::invalidRequest('resource');
        }

        $payload = $this->refreshTokenPayload($request);
        $scopeIds = $this->scopeIdsFromPayload($payload);
        if (! $this->resources->allows($resource, $scopeIds)) {
            throw OAuthServerException::invalidGrant('Resource does not match refresh token');
        }

        $accessTokenId = $payload['access_token_id'] ?? null;
        if (! is_string($accessTokenId) || $accessTokenId === '') {
            throw OAuthServerException::invalidRefreshToken('Refresh token is malformed');
        }

        $grant = $this->grants->findByAccessTokenId($accessTokenId);
        if ($grant === null) {
            throw OAuthServerException::invalidGrant('Authorization grant is missing');
        }

        return $this->grants->rotate(
            $grant->id,
            function (OAuthGrant $lockedGrant) use ($resource, $request, $responseType, $accessTokenTTL) {
                if ($lockedGrant->resource !== $resource) {
                    throw OAuthServerException::invalidGrant('Resource does not match authorization grant');
                }

                $this->setRefreshTokenTTL($this->grants->remainingRefreshTtl($lockedGrant));
                $this->context->begin($lockedGrant->id);

                try {
                    return parent::respondToAccessTokenRequest($request, $responseType, $accessTokenTTL);
                } finally {
                    $this->context->clear();
                }
            },
        );
    }

    /**
     * 暗号化された refresh token payload を返す
     *
     * @param ServerRequestInterface $request Token 要求
     * @return array<string, mixed>
     *
     * @throws OAuthServerException Refresh token を復号できない場合
     */
    private function refreshTokenPayload(ServerRequestInterface $request): array
    {
        $refreshToken = $this->getRequestParameter('refresh_token', $request);
        if ($refreshToken === null) {
            throw OAuthServerException::invalidRequest('refresh_token');
        }

        try {
            /** @var array<string, mixed> $payload */
            $payload = json_decode($this->decrypt($refreshToken), true, 512, JSON_THROW_ON_ERROR);
        } catch (Exception) {
            throw OAuthServerException::invalidRefreshToken('Cannot decrypt the refresh token');
        }

        return $payload;
    }

    /**
     * Payload から scope 識別子を取り出す
     *
     * @param array<string, mixed> $payload Refresh token payload
     * @return list<string>
     *
     * @throws OAuthServerException Scope が不正な場合
     */
    private function scopeIdsFromPayload(array $payload): array
    {
        if (! is_array($payload['scopes'] ?? null)) {
            throw OAuthServerException::invalidRefreshToken('Refresh token scopes are invalid');
        }

        return array_values(array_filter(
            $payload['scopes'],
            static fn (mixed $scope): bool => is_string($scope) && $scope !== '',
        ));
    }
}
