<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\McpOAuth\Dto\OAuthConsentView;
use Illuminate\Http\Request;

/**
 * OAuth 同意画面用 Wire
 *
 * @mixin OAuthConsentView
 */
class OAuthConsentResource extends CamelCaseJsonResource
{
    /**
     * @param  Request $request HTTP リクエスト
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var OAuthConsentView $view */
        $view = $this->resource;

        return [
            'authorization_id' => $view->authorizationId,
            'client_id' => $view->clientId,
            'client_name' => $view->clientName,
            'resource' => $view->resource,
            'resource_kind' => $view->resourceKind,
            'scopes' => $view->scopes,
            'publish_requested' => $view->publishRequested,
            'user_can_publish' => $view->userCanPublish,
        ];
    }
}
