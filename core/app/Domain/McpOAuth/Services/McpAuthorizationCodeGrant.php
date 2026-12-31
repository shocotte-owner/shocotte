<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Services;

use App\Domain\McpOAuth\Dto\McpAuthorizationRequest;
use DateInterval;
use DateMalformedIntervalStringException;
use DateTimeImmutable;
use Exception;
use JsonException;
use League\OAuth2\Server\Entities\ScopeEntityInterface;
use League\OAuth2\Server\Entities\UserEntityInterface;
use League\OAuth2\Server\Exception\OAuthServerException;
use League\OAuth2\Server\Exception\UniqueTokenIdentifierConstraintViolationException;
use League\OAuth2\Server\Grant\AuthCodeGrant;
use League\OAuth2\Server\Repositories\AuthCodeRepositoryInterface;
use League\OAuth2\Server\Repositories\RefreshTokenRepositoryInterface;
use League\OAuth2\Server\RequestTypes\AuthorizationRequestInterface;
use League\OAuth2\Server\ResponseTypes\RedirectResponse;
use League\OAuth2\Server\ResponseTypes\ResponseTypeInterface;
use LogicException;
use Psr\Http\Message\ServerRequestInterface;
use stdClass;

/**
 * S256 と RFC 8707 resource を必須にする Authorization Code grant
 */
class McpAuthorizationCodeGrant extends AuthCodeGrant
{
    /**
     * @param AuthCodeRepositoryInterface     $authCodeRepository     認可コード repository
     * @param RefreshTokenRepositoryInterface $refreshTokenRepository Refresh token repository
     * @param DateInterval                    $mcpAuthCodeTtl         認可コード有効期間
     * @param McpOAuthResourceCatalog         $resources              Resource 定義
     * @param string                          $issuer                 認可サーバー issuer
     * @param McpOAuthGrantService            $grants                 Grant サービス
     * @param McpOAuthGrantContext            $context                発行中 grant
     *
     * @throws Exception 親 AuthCodeGrant の初期化に失敗した場合
     */
    public function __construct(
        AuthCodeRepositoryInterface $authCodeRepository,
        RefreshTokenRepositoryInterface $refreshTokenRepository,
        private readonly DateInterval $mcpAuthCodeTtl,
        private readonly McpOAuthResourceCatalog $resources,
        private readonly string $issuer,
        private readonly McpOAuthGrantService $grants,
        private readonly McpOAuthGrantContext $context,
    ) {
        parent::__construct($authCodeRepository, $refreshTokenRepository, $mcpAuthCodeTtl);
    }

    /**
     * S256、resource、scope の組み合わせを検証する
     *
     * @param ServerRequestInterface $request 認可要求
     *
     * @throws OAuthServerException 認可要求が契約を満たさない場合
     */
    public function validateAuthorizationRequest(
        ServerRequestInterface $request,
    ): AuthorizationRequestInterface {
        $authorizationRequest = parent::validateAuthorizationRequest($request);
        if (! $authorizationRequest instanceof McpAuthorizationRequest) {
            throw new LogicException('Unexpected authorization request type');
        }

        if ($authorizationRequest->getCodeChallengeMethod() !== 'S256') {
            throw OAuthServerException::invalidRequest(
                'code_challenge_method',
                'code_challenge_method must be S256',
            );
        }

        $resource = $this->getQueryStringParameter('resource', $request);
        if ($resource === null) {
            throw OAuthServerException::invalidRequest('resource');
        }

        // AS の scopes_supported 全件を resource 付きで送るクライアント向けに、
        // 当該 resource が許可する scope だけを残す（Codex 等）
        $requestedScopes = $authorizationRequest->getScopes();
        $allowedScopeIds = $this->resources->filterScopesForResource(
            $resource,
            $this->scopeIds($requestedScopes),
        );
        if ($allowedScopeIds === []) {
            throw OAuthServerException::invalidRequest('resource');
        }

        $authorizationRequest->setScopes(array_values(array_filter(
            $requestedScopes,
            static fn (ScopeEntityInterface $scope): bool => in_array(
                $scope->getIdentifier(),
                $allowedScopeIds,
                true,
            ),
        )));
        $authorizationRequest->setResource($resource);

        return $authorizationRequest;
    }

    /**
     * Token 要求の resource が認可コードと一致することを検証する
     *
     * Grant は親クラスの PKCE・コード検証が通ったあと、access token 永続化時にだけ作成する
     *
     * @param ServerRequestInterface $request        Token 要求
     * @param ResponseTypeInterface  $responseType   Token 応答
     * @param DateInterval           $accessTokenTTL Access token 有効期間
     *
     * @throws OAuthServerException Token 要求が契約を満たさない場合
     * @throws DateMalformedIntervalStringException Refresh TTL の間隔文字列が不正な場合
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

        $payload = $this->authorizationCodePayload($request);
        if (! isset($payload->resource) || ! is_string($payload->resource) || $payload->resource !== $resource) {
            throw OAuthServerException::invalidGrant('Resource does not match authorization request');
        }

        $expiresAt = (new DateTimeImmutable)->add($this->grants->initialRefreshTtl());
        $this->context->planInitialExpiresAt($expiresAt);
        $this->setRefreshTokenTTL(new DateInterval(
            'PT'.max(1, $expiresAt->getTimestamp() - time()).'S',
        ));

        try {
            return parent::respondToAccessTokenRequest($request, $responseType, $accessTokenTTL);
        } finally {
            $this->context->clear();
        }
    }

    /**
     * resource と issuer を認可コード応答へ含める
     *
     * @param AuthorizationRequestInterface $authorizationRequest 認可要求
     *
     * @throws OAuthServerException 利用者が拒否した場合
     * @throws JsonException 認可コード payload の JSON 化に失敗した場合
     */
    public function completeAuthorizationRequest(
        AuthorizationRequestInterface $authorizationRequest,
    ): ResponseTypeInterface {
        if (! $authorizationRequest instanceof McpAuthorizationRequest) {
            throw new LogicException('Unexpected authorization request type');
        }

        $user = $authorizationRequest->getUser();
        if (! $user instanceof UserEntityInterface) {
            throw new LogicException('Authorization request requires a user');
        }

        $redirectUri = $authorizationRequest->getRedirectUri()
            ?? $this->getClientRedirectUri($authorizationRequest->getClient());
        if (! $authorizationRequest->isAuthorizationApproved()) {
            throw OAuthServerException::accessDenied(
                'The user denied the request',
                $this->makeRedirectUri($redirectUri, [
                    'state' => $authorizationRequest->getState(),
                    'iss' => $this->issuer,
                ]),
            );
        }

        return $this->approvedResponse($authorizationRequest, $redirectUri, $user);
    }

    /**
     * resource を保持できる認可要求を作成
     */
    protected function createAuthorizationRequest(): AuthorizationRequestInterface
    {
        return new McpAuthorizationRequest;
    }

    /**
     * 認可済み要求を暗号化した認可コードへ変換する
     *
     * @param McpAuthorizationRequest $request     認可要求
     * @param string                  $redirectUri Callback URL
     * @param UserEntityInterface     $user        利用者
     *
     * @throws JsonException Payload の JSON 化に失敗した場合
     * @throws OAuthServerException 認可コードを発行できない場合
     * @throws UniqueTokenIdentifierConstraintViolationException 識別子が重複した場合
     */
    private function approvedResponse(
        McpAuthorizationRequest $request,
        string $redirectUri,
        UserEntityInterface $user,
    ): ResponseTypeInterface {
        $authCode = $this->issueAuthCode(
            $this->mcpAuthCodeTtl,
            $request->getClient(),
            $user->getIdentifier(),
            $request->getRedirectUri(),
            $request->getScopes(),
        );
        $payload = json_encode([
            'client_id' => $authCode->getClient()->getIdentifier(),
            'redirect_uri' => $authCode->getRedirectUri(),
            'auth_code_id' => $authCode->getIdentifier(),
            'scopes' => $authCode->getScopes(),
            'user_id' => $authCode->getUserIdentifier(),
            'expire_time' => $authCode->getExpiryDateTime()->getTimestamp(),
            'code_challenge' => $request->getCodeChallenge(),
            'code_challenge_method' => $request->getCodeChallengeMethod(),
            'resource' => $request->getResource(),
        ], JSON_THROW_ON_ERROR);

        $response = new RedirectResponse;
        $response->setRedirectUri($this->makeRedirectUri($redirectUri, [
            'code' => $this->encrypt($payload),
            'state' => $request->getState(),
            'iss' => $this->issuer,
        ]));

        return $response;
    }

    /**
     * 暗号化された認可コード payload を返す
     *
     * @param ServerRequestInterface $request Token 要求
     *
     * @throws OAuthServerException 認可コードを復号できない場合
     */
    private function authorizationCodePayload(ServerRequestInterface $request): stdClass
    {
        $code = $this->getRequestParameter('code', $request);
        if ($code === null) {
            throw OAuthServerException::invalidRequest('code');
        }

        try {
            $payload = json_decode($this->decrypt($code), false, 512, JSON_THROW_ON_ERROR);
        } catch (Exception|LogicException) {
            throw OAuthServerException::invalidGrant('Cannot validate authorization code');
        }

        if (! $payload instanceof stdClass) {
            throw OAuthServerException::invalidGrant('Authorization code is malformed');
        }

        return $payload;
    }

    /**
     * Scope entity を識別子へ変換
     *
     * @param ScopeEntityInterface[] $scopes Scope entity
     * @return list<string>
     */
    private function scopeIds(array $scopes): array
    {
        return array_values(array_map(
            static fn (ScopeEntityInterface $scope): string => $scope->getIdentifier(),
            $scopes,
        ));
    }
}
