<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Services;

use App\Domain\McpOAuth\Dto\McpResourceTokenValidationResult;
use App\Models\User;
use Illuminate\Contracts\Config\Repository;
use Laravel\Passport\Passport;
use Laravel\Passport\Token;
use League\OAuth2\Server\Entities\ScopeEntityInterface;
use Throwable;

/**
 * MCP protected resource 向け access token の毎回検証
 */
readonly class McpOAuthResourceTokenValidationService
{
    /**
     * @param McpOAuthAccessTokenJwtReader $jwt     JWT 読取
     * @param McpOAuthGrantService         $grants  Grant サービス
     * @param McpOAuthResourceCatalog      $catalog Resource 定義
     * @param ContentMcpPublishPolicy      $publish コンテンツ公開許可
     * @param Repository                   $config  アプリケーション設定
     */
    public function __construct(
        private McpOAuthAccessTokenJwtReader $jwt,
        private McpOAuthGrantService $grants,
        private McpOAuthResourceCatalog $catalog,
        private ContentMcpPublishPolicy $publish,
        private Repository $config,
    ) {}

    /**
     * Bearer access token が期待 resource で使えるか検証する
     *
     * @param string|null $accessToken      Access token JWT
     * @param string|null $expectedResource Canonical resource URL
     */
    public function validate(
        ?string $accessToken,
        ?string $expectedResource,
    ): McpResourceTokenValidationResult {
        $resourceError = $this->rejectInvalidResource($expectedResource);
        if ($resourceError !== null) {
            return $resourceError;
        }

        /** @var string $expectedResource */
        $tokenError = $this->rejectInvalidAccessToken($accessToken, $expectedResource);
        if ($tokenError !== null) {
            return $tokenError;
        }

        /** @var string $accessToken */
        return $this->authorizeStoredToken($accessToken, $expectedResource);
    }

    /**
     * 期待 resource の入力不正を拒否する
     *
     * @param string|null $expectedResource Canonical resource
     */
    private function rejectInvalidResource(
        ?string $expectedResource,
    ): ?McpResourceTokenValidationResult {
        if ($expectedResource === null || $expectedResource === '') {
            return McpResourceTokenValidationResult::invalidRequest();
        }

        if (! $this->catalog->isKnownResource($expectedResource)) {
            return McpResourceTokenValidationResult::invalidRequest();
        }

        return null;
    }

    /**
     * JWT 署名・claim 段階の拒否
     *
     * @param string|null $accessToken      Access token JWT
     * @param string      $expectedResource Canonical resource
     */
    private function rejectInvalidAccessToken(
        ?string $accessToken,
        string $expectedResource,
    ): ?McpResourceTokenValidationResult {
        if ($accessToken === null || $accessToken === '') {
            return McpResourceTokenValidationResult::unauthorized();
        }

        if (! $this->jwt->hasPublicKey()) {
            return McpResourceTokenValidationResult::unavailable();
        }

        $claims = $this->jwt->parse($accessToken);
        if ($claims === null || ! $this->claimsMatchResource($claims, $expectedResource)) {
            return McpResourceTokenValidationResult::unauthorized();
        }

        return null;
    }

    /**
     * DB token・grant・利用者を検証して成功結果を返す
     *
     * @param string $accessToken      Access token JWT
     * @param string $expectedResource Canonical resource
     */
    private function authorizeStoredToken(
        string $accessToken,
        string $expectedResource,
    ): McpResourceTokenValidationResult {
        $claims = $this->jwt->parse($accessToken);
        if ($claims === null) {
            return McpResourceTokenValidationResult::unauthorized();
        }

        $token = Passport::token()->newQuery()->find($claims['jti']);
        if (! $token instanceof Token || ! $this->storedTokenMatches($token, $expectedResource)) {
            return McpResourceTokenValidationResult::unauthorized();
        }

        if (! $this->grantIsUsable($claims['jti'], $token)) {
            return McpResourceTokenValidationResult::unauthorized();
        }

        $user = User::query()->find($token->user_id);
        if ($user === null || ! $user->canAccessBackend()) {
            return McpResourceTokenValidationResult::unauthorized();
        }

        $clientId = $this->clientIdFromToken($token);
        if ($clientId === null) {
            return McpResourceTokenValidationResult::unauthorized();
        }

        return McpResourceTokenValidationResult::active(
            $expectedResource,
            $this->publish->effectiveScopes(
                $expectedResource,
                $this->scopeIds($token->scopes),
            ),
            (string) $user->getKey(),
            $clientId,
            $this->grantIdFromToken($token),
        );
    }

    /**
     * Passport token から client id を取る
     *
     * @param  Token $token Passport token
     */
    private function clientIdFromToken(Token $token): ?string
    {
        $clientId = (string) $token->client_id;

        return $clientId === '' ? null : $clientId;
    }

    /**
     * Passport token から grant id を取る（無ければ null）
     *
     * @param  Token $token Passport token
     */
    private function grantIdFromToken(Token $token): ?string
    {
        if (! is_string($token->grant_id) || $token->grant_id === '') {
            return null;
        }

        return $token->grant_id;
    }

    /**
     * JWT claim が issuer／期限／audience を満たすか
     *
     * @param array<string, mixed> $claims           JWT claim
     * @param string               $expectedResource Canonical resource
     */
    private function claimsMatchResource(array $claims, string $expectedResource): bool
    {
        $issuer = rtrim((string) $this->config->get('mcp_oauth.issuer'), '/');
        $claimIssuer = is_string($claims['issuer'] ?? null) ? $claims['issuer'] : '';
        if (rtrim($claimIssuer, '/') !== $issuer) {
            return false;
        }

        $expiresAt = $claims['expiresAt'] ?? null;
        if ($expiresAt instanceof \DateTimeImmutable && $expiresAt->getTimestamp() <= time()) {
            return false;
        }

        $audiences = $claims['audiences'] ?? [];
        if (! is_array($audiences)) {
            return false;
        }

        return in_array($expectedResource, $audiences, true);
    }

    /**
     * DB 上の access token が有効で resource 一致するか
     *
     * @param Token  $token            Passport token
     * @param string $expectedResource Canonical resource
     */
    private function storedTokenMatches(Token $token, string $expectedResource): bool
    {
        if ($token->revoked) {
            return false;
        }

        if ((string) $token->resource !== $expectedResource) {
            return false;
        }

        return $token->expires_at === null || ! $token->expires_at->isPast();
    }

    /**
     * grant があれば利用可能であること
     *
     * @param string $accessTokenId Access token id
     * @param Token  $token         Passport token
     */
    private function grantIsUsable(string $accessTokenId, Token $token): bool
    {
        if (! is_string($token->grant_id) || $token->grant_id === '') {
            return true;
        }

        $grant = $this->grants->findByAccessTokenId($accessTokenId);
        if ($grant === null) {
            return false;
        }

        try {
            $this->grants->assertUsable($grant);
        } catch (Throwable) {
            return false;
        }

        $this->grants->touch($grant);

        return true;
    }

    /**
     * Passport scopes 属性を識別子配列にする
     *
     * @param mixed $scopes Passport scopes
     * @return list<string>
     */
    private function scopeIds(mixed $scopes): array
    {
        if (! is_array($scopes)) {
            return [];
        }

        $ids = [];
        foreach ($scopes as $scope) {
            if (is_string($scope) && $scope !== '') {
                $ids[] = $scope;

                continue;
            }
            if ($scope instanceof ScopeEntityInterface) {
                $ids[] = $scope->getIdentifier();
            }
        }

        return array_values(array_unique($ids));
    }
}
