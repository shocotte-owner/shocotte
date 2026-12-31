<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Services;

use App\Domain\McpOAuth\Dto\McpAccessToken;
use Illuminate\Contracts\Config\Repository;
use Illuminate\Contracts\Events\Dispatcher;
use Laravel\Passport\Bridge\AccessTokenRepository;
use Laravel\Passport\Events\AccessTokenCreated;
use Laravel\Passport\Passport;
use League\OAuth2\Server\Entities\AccessTokenEntityInterface;
use League\OAuth2\Server\Entities\ClientEntityInterface;
use League\OAuth2\Server\Entities\ScopeEntityInterface;
use LogicException;

/**
 * Resource audience と grant を access token に保存する
 */
class McpAccessTokenRepository extends AccessTokenRepository
{
    /**
     * @param Dispatcher              $events    イベント dispatcher
     * @param McpOAuthResourceCatalog $resources Resource 定義
     * @param Repository              $config    アプリケーション設定
     * @param McpOAuthGrantService    $grants    Grant サービス
     * @param McpOAuthGrantContext    $context   発行中 grant
     */
    public function __construct(
        Dispatcher $events,
        private readonly McpOAuthResourceCatalog $resources,
        private readonly Repository $config,
        private readonly McpOAuthGrantService $grants,
        private readonly McpOAuthGrantContext $context,
    ) {
        parent::__construct($events);
    }

    /**
     * Resource audience 付き access token entity を作成
     *
     * @param ClientEntityInterface  $clientEntity   OAuth client
     * @param ScopeEntityInterface[] $scopes         Scope entity
     * @param string|null            $userIdentifier 利用者識別子
     */
    public function getNewToken(
        ClientEntityInterface $clientEntity,
        array $scopes,
        ?string $userIdentifier = null,
    ): AccessTokenEntityInterface {
        $resource = $this->resources->resourceForScopes(array_values(array_map(
            static fn (ScopeEntityInterface $scope): string => $scope->getIdentifier(),
            $scopes,
        )));
        if ($resource === null) {
            throw new LogicException('OAuth scopes do not resolve to one resource');
        }

        return new McpAccessToken(
            $userIdentifier,
            $scopes,
            $clientEntity,
            (string) $this->config->get('mcp_oauth.issuer'),
            $resource,
        );
    }

    /**
     * Access token・resource・grant を保存
     *
     * @param AccessTokenEntityInterface $accessTokenEntity Access token entity
     */
    public function persistNewAccessToken(AccessTokenEntityInterface $accessTokenEntity): void
    {
        if (! $accessTokenEntity instanceof McpAccessToken) {
            throw new LogicException('Unexpected access token entity');
        }

        $userId = $accessTokenEntity->getUserIdentifier();
        if ($userId === null || $userId === '') {
            throw new LogicException('Access token requires a user');
        }

        $scopeIds = array_values(array_map(
            static fn (ScopeEntityInterface $scope): string => $scope->getIdentifier(),
            $accessTokenEntity->getScopes(),
        ));
        $grantId = $this->context->grantId();
        if ($grantId === null) {
            $grant = $this->grants->create(
                $userId,
                $accessTokenEntity->getClient()->getIdentifier(),
                $accessTokenEntity->getResource(),
                $scopeIds,
                $this->context->initialExpiresAt(),
            );
            $grantId = $grant->id;
            $this->context->begin($grantId);
        }

        Passport::token()->forceFill([
            'id' => $id = $accessTokenEntity->getIdentifier(),
            'user_id' => $userId,
            'client_id' => $clientId = $accessTokenEntity->getClient()->getIdentifier(),
            'grant_id' => $grantId,
            'scopes' => $accessTokenEntity->getScopes(),
            'resource' => $accessTokenEntity->getResource(),
            'revoked' => false,
            'expires_at' => $accessTokenEntity->getExpiryDateTime(),
        ])->save();

        $this->events->dispatch(new AccessTokenCreated($id, $userId, $clientId));
    }
}
