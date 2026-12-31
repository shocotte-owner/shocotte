<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Services;

use App\Contracts\AuthorizationGate;
use App\Domain\McpOAuth\Dto\McpAuthorizationRequest;
use App\Domain\McpOAuth\Dto\OAuthAuthorizationDecision;
use App\Domain\McpOAuth\Dto\OAuthAuthorizationQuery;
use App\Domain\McpOAuth\Dto\OAuthConsentView;
use App\Enums\Ability;
use App\Models\User;
use GuzzleHttp\Psr7\Response;
use GuzzleHttp\Psr7\ServerRequest;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Contracts\Encryption\Encrypter;
use JsonException;
use Laravel\Passport\Bridge\User as PassportUser;
use Laravel\Passport\Client;
use Laravel\Passport\Passport;
use League\OAuth2\Server\AuthorizationServer;
use League\OAuth2\Server\Entities\ScopeEntityInterface;
use League\OAuth2\Server\Exception\OAuthServerException;
use LogicException;
use RuntimeException;

/**
 * 同意画面用の認可プレビューと許可／拒否
 */
readonly class McpOAuthConsentService
{
    private const int AUTHORIZATION_TTL_SECONDS = 600;

    /**
     * @param AuthorizationServer   $authorizationServer 認可サーバー
     * @param McpOAuthConfiguration $configuration       OAuth 構成
     * @param AuthorizationGate     $gate                Ability 判定
     * @param Encrypter             $encrypter           Laravel encrypter
     * @param McpOAuthAuditService  $audit               MCP 監査
     */
    public function __construct(
        private AuthorizationServer $authorizationServer,
        private McpOAuthConfiguration $configuration,
        private AuthorizationGate $gate,
        private Encrypter $encrypter,
        private McpOAuthAuditService $audit,
    ) {}

    /**
     * 認可クエリを検証し同意画面用 payload を返す
     *
     * @param OAuthAuthorizationQuery $query 認可クエリ
     * @param User                    $user  バックエンド利用者
     *
     * @throws OAuthServerException 認可要求が契約を満たさない場合
     */
    public function preview(OAuthAuthorizationQuery $query, User $user): OAuthConsentView
    {
        $authorization = $this->validatedAuthorization($query);
        $scopeIds = $this->scopeIds($authorization);
        $resource = $authorization->getResource();
        $client = $this->clientOrFail($query->clientId);

        return new OAuthConsentView(
            authorizationId: $this->issueAuthorizationId($query, $user),
            clientId: $query->clientId,
            clientName: (string) $client->name,
            resource: $resource,
            resourceKind: $this->resourceKind($resource),
            scopes: $this->scopeViews($scopeIds),
            publishRequested: in_array('mcp:content:publish', $scopeIds, true),
            userCanPublish: $this->userCanPublish($user),
        );
    }

    /**
     * 同意を許可し callback redirect を返す
     *
     * @param string $authorizationId 一時識別子
     * @param User   $user            バックエンド利用者
     *
     * @throws OAuthServerException 認可要求が契約を満たさない場合
     */
    public function approve(string $authorizationId, User $user): OAuthAuthorizationDecision
    {
        return $this->decide($authorizationId, $user, true);
    }

    /**
     * 同意を拒否し callback redirect を返す
     *
     * @param string $authorizationId 一時識別子
     * @param User   $user            バックエンド利用者
     *
     * @throws OAuthServerException 認可要求が契約を満たさない場合
     */
    public function deny(string $authorizationId, User $user): OAuthAuthorizationDecision
    {
        return $this->decide($authorizationId, $user, false);
    }

    /**
     * 許可または拒否を完了する
     *
     * @param string  $authorizationId 一時識別子
     * @param User    $user            バックエンド利用者
     * @param boolean $approved        許可するか
     *
     * @throws OAuthServerException 認可要求が契約を満たさない場合
     */
    private function decide(
        string $authorizationId,
        User $user,
        bool $approved,
    ): OAuthAuthorizationDecision {
        $query = $this->queryFromAuthorizationId($authorizationId, $user);
        $authorization = $this->validatedAuthorization($query);
        $userId = (string) $user->getAuthIdentifier();
        if ($userId === '') {
            throw new LogicException('Authenticated user is missing an identifier');
        }

        $authorization->setUser(new PassportUser($userId));
        $authorization->setAuthorizationApproved($approved);

        try {
            $response = $this->authorizationServer->completeAuthorizationRequest(
                $authorization,
                new Response,
            );
        } catch (OAuthServerException $exception) {
            if ($exception->hasRedirect()) {
                $this->recordConsentAudit($approved, $user, $query, $authorization);

                return new OAuthAuthorizationDecision(
                    $this->redirectUriWithErrorPayload($exception),
                );
            }

            throw $exception;
        }

        $location = $response->getHeaderLine('Location');
        if ($location === '') {
            throw new RuntimeException('Authorization response is missing Location');
        }

        $this->recordConsentAudit($approved, $user, $query, $authorization);

        return new OAuthAuthorizationDecision($location);
    }

    /**
     * 同意の許可／拒否を activity_logs へ残す
     *
     * @param boolean                 $approved      許可したか
     * @param User                    $user          利用者
     * @param OAuthAuthorizationQuery $query         認可クエリ
     * @param McpAuthorizationRequest $authorization 検証済み認可要求
     */
    private function recordConsentAudit(
        bool $approved,
        User $user,
        OAuthAuthorizationQuery $query,
        McpAuthorizationRequest $authorization,
    ): void {
        $actorId = (int) $user->getKey();
        if ($actorId < 1) {
            return;
        }

        $scopes = $this->scopeIds($authorization);
        $resource = (string) $authorization->getResource();

        if ($approved) {
            $this->audit->recordOAuthApproved(
                $actorId,
                $query->clientId,
                $resource,
                $scopes,
            );

            return;
        }

        $this->audit->recordOAuthDenied(
            $actorId,
            $query->clientId,
            $resource,
            $scopes,
        );
    }

    /**
     * OAuth 例外の redirect に error payload を付与する
     *
     * @param OAuthServerException $exception OAuth 例外
     */
    private function redirectUriWithErrorPayload(OAuthServerException $exception): string
    {
        $redirectUri = (string) $exception->getRedirectUri();
        $separator = str_contains($redirectUri, '?') ? '&' : '?';

        return $redirectUri.$separator.http_build_query($exception->getPayload());
    }

    /**
     * League で認可要求を検証する
     *
     * @param OAuthAuthorizationQuery $query 認可クエリ
     *
     * @throws OAuthServerException 認可要求が契約を満たさない場合
     */
    private function validatedAuthorization(OAuthAuthorizationQuery $query): McpAuthorizationRequest
    {
        $authorization = $this->authorizationServer->validateAuthorizationRequest(
            (new ServerRequest('GET', '/oauth/authorize'))
                ->withQueryParams($query->toQueryParams()),
        );
        if (! $authorization instanceof McpAuthorizationRequest) {
            throw new LogicException('Unexpected authorization request type');
        }

        return $authorization;
    }

    /**
     * 一時識別子を発行する
     *
     * @param OAuthAuthorizationQuery $query 認可クエリ
     * @param User                    $user  利用者
     */
    private function issueAuthorizationId(OAuthAuthorizationQuery $query, User $user): string
    {
        try {
            $payload = json_encode([
                'params' => $query->toStoredParams(),
                'user_id' => (string) $user->getAuthIdentifier(),
                'exp' => time() + self::AUTHORIZATION_TTL_SECONDS,
            ], JSON_THROW_ON_ERROR);
        } catch (JsonException $exception) {
            throw new RuntimeException('Failed to encode authorization id', 0, $exception);
        }

        return $this->encrypter->encrypt($payload, false);
    }

    /**
     * 一時識別子から認可クエリを復元する
     *
     * @param string $authorizationId 一時識別子
     * @param User   $user            利用者
     *
     * @throws OAuthServerException 識別子が不正または期限切れの場合
     */
    private function queryFromAuthorizationId(string $authorizationId, User $user): OAuthAuthorizationQuery
    {
        if ($authorizationId === '') {
            throw OAuthServerException::invalidRequest('authorization_id');
        }

        try {
            $decoded = json_decode(
                $this->encrypter->decrypt($authorizationId, false),
                true,
                512,
                JSON_THROW_ON_ERROR,
            );
        } catch (DecryptException|JsonException) {
            throw OAuthServerException::invalidRequest('authorization_id');
        }

        if (! is_array($decoded)) {
            throw OAuthServerException::invalidRequest('authorization_id');
        }

        $userId = $decoded['user_id'] ?? null;
        $exp = $decoded['exp'] ?? null;
        $params = $decoded['params'] ?? null;
        if (! is_string($userId) || $userId !== (string) $user->getAuthIdentifier()) {
            throw OAuthServerException::invalidRequest('authorization_id');
        }
        if (! is_int($exp) || $exp < time()) {
            throw OAuthServerException::invalidRequest('authorization_id');
        }
        if (! is_array($params)) {
            throw OAuthServerException::invalidRequest('authorization_id');
        }

        /** @var array<string, mixed> $params */
        return OAuthAuthorizationQuery::fromInput($params);
    }

    /**
     * Client を返す
     *
     * @param string $clientId Client 識別子
     *
     * @throws OAuthServerException 未知または失効した client のとき
     */
    private function clientOrFail(string $clientId): Client
    {
        /** @var Client|null $client */
        $client = Passport::client()->newQuery()->find($clientId);
        if ($client === null || $client->revoked) {
            throw OAuthServerException::invalidRequest('client_id');
        }

        return $client;
    }

    /**
     * resource の種別を返す
     *
     * @param string $resource Canonical resource
     */
    private function resourceKind(string $resource): string
    {
        foreach ($this->configuration->resources() as $kind => $definition) {
            if ($definition['resource'] === $resource) {
                return $kind;
            }
        }

        throw new LogicException('Validated resource has no configured kind');
    }

    /**
     * Scope 表示用の配列を返す
     *
     * @param list<string> $scopeIds Scope 識別子
     * @return list<array{id: string, description: string}>
     */
    private function scopeViews(array $scopeIds): array
    {
        $labels = $this->configuration->scopes();
        $views = [];
        foreach ($scopeIds as $scopeId) {
            $views[] = [
                'id' => $scopeId,
                'description' => $labels[$scopeId] ?? $scopeId,
            ];
        }

        return $views;
    }

    /**
     * Scope entity を識別子へ変換
     *
     * @param McpAuthorizationRequest $authorization 認可要求
     * @return list<string>
     */
    private function scopeIds(McpAuthorizationRequest $authorization): array
    {
        return array_values(array_map(
            static fn (ScopeEntityInterface $scope): string => $scope->getIdentifier(),
            $authorization->getScopes(),
        ));
    }

    /**
     * 公開中コンテンツ変更の ability があるか
     *
     * @param User $user 利用者
     */
    private function userCanPublish(User $user): bool
    {
        return $this->gate->can($user, Ability::ArticlesManage->value)
            || $this->gate->can($user, Ability::PagesManage->value);
    }
}
