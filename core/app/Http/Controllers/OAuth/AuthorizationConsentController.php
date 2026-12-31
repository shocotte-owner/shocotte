<?php

declare(strict_types=1);

namespace App\Http\Controllers\OAuth;

use App\Domain\McpOAuth\Actions\ApproveOAuthAuthorization;
use App\Domain\McpOAuth\Actions\DenyOAuthAuthorization;
use App\Domain\McpOAuth\Actions\PreviewOAuthAuthorization;
use App\Domain\McpOAuth\Dto\OAuthAuthorizationQuery;
use App\Http\Requests\OAuthAuthorizationDecisionRequest;
use App\Http\Resources\OAuthConsentResource;
use App\Models\User;
use App\Support\AuthenticatedUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use League\OAuth2\Server\Exception\OAuthServerException;

/**
 * OAuth 同意画面用の認可プレビューと許可／拒否
 */
readonly class AuthorizationConsentController
{
    /**
     * @param PreviewOAuthAuthorization $preview プレビュー Action
     * @param ApproveOAuthAuthorization $approve 許可 Action
     * @param DenyOAuthAuthorization    $deny    拒否 Action
     */
    public function __construct(
        private PreviewOAuthAuthorization $preview,
        private ApproveOAuthAuthorization $approve,
        private DenyOAuthAuthorization $deny,
    ) {}

    /**
     * 認可クエリを検証し同意 payload を返す
     *
     * @param Request $request HTTP リクエスト
     */
    public function show(Request $request): JsonResponse
    {
        try {
            $view = $this->preview->handle(
                OAuthAuthorizationQuery::fromInput($request->query()),
                $this->backendUser($request),
            );
        } catch (OAuthServerException $exception) {
            return $this->oauthError($exception);
        }

        return response()->json(OAuthConsentResource::make($view)->resolve());
    }

    /**
     * 同意を許可し redirect URI を返す
     *
     * @param OAuthAuthorizationDecisionRequest $request 許可入力
     */
    public function approve(OAuthAuthorizationDecisionRequest $request): JsonResponse
    {
        try {
            $decision = $this->approve->handle(
                (string) $request->validated('authorization_id'),
                $this->backendUser($request),
            );
        } catch (OAuthServerException $exception) {
            return $this->oauthError($exception);
        }

        return response()->json(['redirectUri' => $decision->redirectUri]);
    }

    /**
     * 同意を拒否し redirect URI を返す
     *
     * @param OAuthAuthorizationDecisionRequest $request 拒否入力
     */
    public function deny(OAuthAuthorizationDecisionRequest $request): JsonResponse
    {
        try {
            $decision = $this->deny->handle(
                (string) $request->validated('authorization_id'),
                $this->backendUser($request),
            );
        } catch (OAuthServerException $exception) {
            return $this->oauthError($exception);
        }

        return response()->json(['redirectUri' => $decision->redirectUri]);
    }

    /**
     * バックエンド利用者を返す
     *
     * @param Request $request HTTP リクエスト
     */
    private function backendUser(Request $request): User
    {
        return AuthenticatedUser::require($request);
    }

    /**
     * OAuth エラーを JSON にする
     *
     * @param OAuthServerException $exception OAuth 例外
     */
    private function oauthError(OAuthServerException $exception): JsonResponse
    {
        $payload = [
            'error' => $exception->getErrorType(),
            'error_description' => $exception->getMessage(),
        ];
        $hint = $exception->getHint();
        if (is_string($hint) && $hint !== '') {
            $payload['hint'] = $hint;
        }

        return response()->json($payload, $exception->getHttpStatusCode());
    }
}
