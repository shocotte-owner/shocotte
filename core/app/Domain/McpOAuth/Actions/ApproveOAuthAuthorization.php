<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Actions;

use App\Domain\McpOAuth\Dto\OAuthAuthorizationDecision;
use App\Domain\McpOAuth\Services\McpOAuthConsentService;
use App\Models\User;
use League\OAuth2\Server\Exception\OAuthServerException;

/**
 * OAuth 同意の許可を編成する
 */
readonly class ApproveOAuthAuthorization
{
    /**
     * @param McpOAuthConsentService $consent Consent サービス
     */
    public function __construct(private McpOAuthConsentService $consent) {}

    /**
     * 同意を許可し redirect URI を返す
     *
     * @param string $authorizationId 一時識別子
     * @param User   $user            バックエンド利用者
     *
     * @throws OAuthServerException 認可要求が契約を満たさない場合
     */
    public function handle(string $authorizationId, User $user): OAuthAuthorizationDecision
    {
        return $this->consent->approve($authorizationId, $user);
    }
}
