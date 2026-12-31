<?php

declare(strict_types=1);

namespace App\Http\Controllers\OAuth;

use App\Domain\McpOAuth\Actions\ReadAuthorizationServerMetadata;
use Illuminate\Http\JsonResponse;

/**
 * MCP OAuth 認可サーバー metadata を公開する
 */
readonly class AuthorizationServerMetadataController
{
    /**
     * @param ReadAuthorizationServerMetadata $readMetadata Metadata 取得 Action
     */
    public function __construct(private ReadAuthorizationServerMetadata $readMetadata) {}

    /**
     * RFC 8414 metadata を返す
     */
    public function show(): JsonResponse
    {
        return response()->json($this->readMetadata->handle());
    }
}
