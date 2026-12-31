<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\McpOAuth\Dto\McpResourceTokenValidationResult;
use Illuminate\Http\Request;

/**
 * MCP resource token 検証の成功応答
 *
 * @mixin McpResourceTokenValidationResult
 */
class McpResourceTokenValidationResource extends CamelCaseJsonResource
{
    /**
     * @param  Request $request リクエスト
     * @return array{
     *     active: bool,
     *     resource: string,
     *     scopes: list<string>,
     *     userId: string,
     *     clientId: string,
     *     grantId: string|null
     * }
     */
    public function toArray(Request $request): array
    {
        /** @var McpResourceTokenValidationResult $result */
        $result = $this->resource;

        return [
            'active' => true,
            'resource' => (string) $result->resource,
            'scopes' => $result->scopes,
            'userId' => (string) $result->userId,
            'clientId' => (string) $result->clientId,
            'grantId' => $result->grantId,
        ];
    }
}
