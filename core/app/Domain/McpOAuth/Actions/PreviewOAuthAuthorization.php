<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Actions;

use App\Domain\McpOAuth\Dto\OAuthAuthorizationQuery;
use App\Domain\McpOAuth\Dto\OAuthConsentView;
use App\Domain\McpOAuth\Services\McpOAuthConsentService;
use App\Models\User;
use League\OAuth2\Server\Exception\OAuthServerException;

/**
 * OAuth 同意画面用の認可プレビューを編成する
 */
readonly class PreviewOAuthAuthorization
{
    /**
     * @param McpOAuthConsentService $consent Consent サービス
     */
    public function __construct(private McpOAuthConsentService $consent) {}

    /**
     * 認可クエリを検証し同意 payload を返す
     *
     * @param OAuthAuthorizationQuery $query 認可クエリ
     * @param User                    $user  バックエンド利用者
     *
     * @throws OAuthServerException 認可要求が契約を満たさない場合
     */
    public function handle(OAuthAuthorizationQuery $query, User $user): OAuthConsentView
    {
        return $this->consent->preview($query, $user);
    }
}
