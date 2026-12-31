<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Services;

use App\Domain\McpOAuth\Exceptions\RefreshTokenReuseException;
use Illuminate\Contracts\Events\Dispatcher;
use Laravel\Passport\Bridge\RefreshToken;
use Laravel\Passport\Bridge\RefreshTokenRepository;
use Laravel\Passport\Events\RefreshTokenCreated;
use Laravel\Passport\Passport;
use League\OAuth2\Server\Entities\RefreshTokenEntityInterface;

/**
 * Refresh 再利用時に同一 grant を一括失効する
 */
class McpRefreshTokenRepository extends RefreshTokenRepository
{
    /**
     * @param Dispatcher $events イベント dispatcher
     */
    public function __construct(
        Dispatcher $events,
    ) {
        parent::__construct($events);
    }

    /**
     * Refresh token を保存する
     *
     * @param RefreshTokenEntityInterface $refreshTokenEntity Refresh token entity
     */
    public function persistNewRefreshToken(RefreshTokenEntityInterface $refreshTokenEntity): void
    {
        Passport::refreshToken()->forceFill([
            'id' => $id = $refreshTokenEntity->getIdentifier(),
            'access_token_id' => $accessTokenId = $refreshTokenEntity->getAccessToken()->getIdentifier(),
            'revoked' => false,
            'expires_at' => $refreshTokenEntity->getExpiryDateTime(),
        ])->save();

        $this->events->dispatch(new RefreshTokenCreated($id, $accessTokenId));
    }

    /**
     * 失効済み refresh の再利用を grant の更新処理へ通知する
     *
     * @param string $tokenId Refresh token 識別子
     *
     * @throws RefreshTokenReuseException 使用済み token が再利用された場合
     */
    public function isRefreshTokenRevoked(string $tokenId): bool
    {
        $refreshToken = Passport::refreshToken()->newQuery()->find($tokenId);
        if ($refreshToken === null) {
            return true;
        }

        if (! $refreshToken->revoked) {
            return false;
        }

        throw RefreshTokenReuseException::invalidRefreshToken('Token has been revoked');
    }

    /**
     * 新しい refresh token entity を返す
     */
    public function getNewRefreshToken(): ?RefreshTokenEntityInterface
    {
        return new RefreshToken;
    }
}
