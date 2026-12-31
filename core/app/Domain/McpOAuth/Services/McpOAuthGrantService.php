<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Services;

use App\Domain\McpOAuth\Exceptions\RefreshTokenReuseException;
use App\Models\OAuthGrant;
use Closure;
use DateInterval;
use DateMalformedIntervalStringException;
use DateTimeImmutable;
use Illuminate\Contracts\Config\Repository;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Laravel\Passport\Passport;
use League\OAuth2\Server\Exception\OAuthServerException;
use League\OAuth2\Server\ResponseTypes\ResponseTypeInterface;
use Throwable;

/**
 * OAuth grant の作成・参照・一括失効
 */
readonly class McpOAuthGrantService
{
    /**
     * @param Repository $config アプリケーション設定
     */
    public function __construct(private Repository $config) {}

    /**
     * 初回 token 発行用の grant を作成する
     *
     * @param string                 $userId    利用者識別子
     * @param string                 $clientId  Client 識別子
     * @param string                 $resource  Canonical resource
     * @param list<string>           $scopeIds  Scope 識別子
     * @param DateTimeImmutable|null $expiresAt 絶対期限（省略時は設定日数から算出）
     *
     * @throws DateMalformedIntervalStringException Refresh 絶対期限の間隔文字列が不正な場合
     */
    public function create(
        string $userId,
        string $clientId,
        string $resource,
        array $scopeIds,
        ?DateTimeImmutable $expiresAt = null,
    ): OAuthGrant {
        $grant = new OAuthGrant;
        $grant->forceFill([
            'id' => (string) Str::uuid(),
            'user_id' => $userId,
            'client_id' => $clientId,
            'resource' => $resource,
            'scopes' => $scopeIds,
            'revoked' => false,
            'expires_at' => $expiresAt ?? (new DateTimeImmutable)->add($this->initialRefreshTtl()),
            'last_used_at' => now(),
        ])->save();

        return $grant->refresh();
    }

    /**
     * 初回 refresh の絶対期限（設定日数）を返す
     *
     * @throws DateMalformedIntervalStringException 間隔文字列が不正な場合
     */
    public function initialRefreshTtl(): DateInterval
    {
        $days = max(1, (int) $this->config->get('mcp_oauth.refreshTokenDays', 30));

        return new DateInterval('P'.$days.'D');
    }

    /**
     * Access token から grant を取得する
     *
     * @param string $accessTokenId Access token 識別子
     */
    public function findByAccessTokenId(string $accessTokenId): ?OAuthGrant
    {
        $accessToken = Passport::token()->newQuery()->find($accessTokenId);
        if ($accessToken === null || ! is_string($accessToken->grant_id) || $accessToken->grant_id === '') {
            return null;
        }

        return OAuthGrant::query()->find($accessToken->grant_id);
    }

    /**
     * Refresh token から grant を取得する
     *
     * @param string $refreshTokenId Refresh token 識別子
     */
    public function findByRefreshTokenId(string $refreshTokenId): ?OAuthGrant
    {
        $refreshToken = Passport::refreshToken()->newQuery()->find($refreshTokenId);
        if ($refreshToken === null) {
            return null;
        }

        return $this->findByAccessTokenId((string) $refreshToken->access_token_id);
    }

    /**
     * 利用可能な grant であることを確認する
     *
     * @param OAuthGrant $grant Grant
     *
     * @throws OAuthServerException Grant が失効または期限切れの場合
     */
    public function assertUsable(OAuthGrant $grant): void
    {
        if ($grant->revoked) {
            throw OAuthServerException::invalidGrant('Authorization grant has been revoked');
        }

        if ($grant->expires_at === null || $grant->expires_at->isPast()) {
            throw OAuthServerException::invalidGrant('Authorization grant has expired');
        }

        $this->assertWithinIdle($grant);
    }

    /**
     * 利用を最終アクセスとして記録する
     *
     * 直近 1 分以内の更新は省く
     *
     * @param OAuthGrant $grant Grant
     */
    public function touch(OAuthGrant $grant): void
    {
        $seenAt = $grant->last_used_at;
        if ($seenAt instanceof Carbon && $seenAt->greaterThan(now()->subMinute())) {
            return;
        }

        $grant->forceFill(['last_used_at' => now()])->save();
    }

    /**
     * この利用者の未失効 grant をすべて失効する
     *
     * @param integer $userId 利用者識別子
     *
     * @throws Throwable トランザクションまたは永続化に失敗した場合
     */
    public function revokeForUser(int $userId): void
    {
        $grantIds = OAuthGrant::query()
            ->where('user_id', $userId)
            ->where('revoked', false)
            ->pluck('id');

        foreach ($grantIds as $grantId) {
            $this->revoke((string) $grantId);
        }
    }

    /**
     * 最終利用が無操作期限内か
     *
     * 時刻が無い grant は作成時刻で見る。期限を過ぎていれば失効と同じ扱い
     *
     * @param OAuthGrant $grant Grant
     *
     * @throws OAuthServerException 無操作期限を過ぎている場合
     */
    private function assertWithinIdle(OAuthGrant $grant): void
    {
        $minutes = max(1, (int) $this->config->get('mcp_oauth.idleTimeoutMinutes', 60));
        $seenAt = $grant->last_used_at ?? $grant->created_at;
        if (! $seenAt instanceof Carbon || $seenAt->lt(now()->subMinutes($minutes))) {
            throw OAuthServerException::invalidGrant('Authorization grant has expired');
        }
    }

    /**
     * Grant の絶対期限までの残り時間を refresh TTL として返す
     *
     * @param OAuthGrant $grant Grant
     *
     * @throws OAuthServerException|DateMalformedIntervalStringException Grant が期限切れの場合
     */
    public function remainingRefreshTtl(OAuthGrant $grant): DateInterval
    {
        $this->assertUsable($grant);
        $seconds = max(1, $grant->expires_at->getTimestamp() - time());

        return new DateInterval('PT'.$seconds.'S');
    }

    /**
     * Grant をロックして refresh を更新し、再利用時の失効を確定する
     *
     * @param string                                     $grantId Grant 識別子
     * @param Closure(OAuthGrant): ResponseTypeInterface $issue   Token 発行処理
     *
     * @throws OAuthServerException|Throwable Grant が利用不可または token が再利用された場合
     */
    public function rotate(string $grantId, Closure $issue): ResponseTypeInterface
    {
        $result = (new OAuthGrant)->getConnection()->transaction(function () use ($grantId, $issue) {
            $grant = OAuthGrant::query()->lockForUpdate()->find($grantId);
            if ($grant === null) {
                throw OAuthServerException::invalidGrant('Authorization grant is missing');
            }
            $this->assertUsable($grant);
            $this->touch($grant);

            try {
                return $issue($grant);
            } catch (RefreshTokenReuseException $exception) {
                $this->revokeLockedGrant($grant);

                // 一括失効を commit してから OAuth エラーを返す
                return $exception;
            }
        });

        if ($result instanceof RefreshTokenReuseException) {
            throw $result;
        }

        return $result;
    }

    /**
     * 同一 grant の access／refresh をすべて失効する
     *
     * @param string $grantId Grant 識別子
     *
     * @throws Throwable トランザクションまたは永続化に失敗した場合
     */
    public function revoke(string $grantId): void
    {
        (new OAuthGrant)->getConnection()->transaction(function () use ($grantId): void {
            $grant = OAuthGrant::query()->lockForUpdate()->find($grantId);
            if ($grant !== null) {
                $this->revokeLockedGrant($grant);
            }
        });
    }

    /**
     * ロック済み grant と関連 token を失効する
     *
     * @param OAuthGrant $grant ロック済み grant
     */
    private function revokeLockedGrant(OAuthGrant $grant): void
    {
        $grantId = $grant->id;
        $accessTokenIds = Passport::token()->newQuery()
            ->where('grant_id', $grantId)
            ->pluck('id')
            ->all();

        Passport::token()->newQuery()
            ->where('grant_id', $grantId)
            ->update(['revoked' => true]);

        if ($accessTokenIds !== []) {
            Passport::refreshToken()->newQuery()
                ->whereIn('access_token_id', $accessTokenIds)
                ->update(['revoked' => true]);
        }

        $grant->forceFill(['revoked' => true])->save();
    }
}
