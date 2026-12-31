<?php

declare(strict_types=1);

namespace App\Http\Controllers\OAuth;

use App\Domain\McpOAuth\Actions\ValidateMcpResourceAccessToken;
use App\Http\Requests\OAuth\ValidateResourceAccessTokenRequest;
use App\Http\Resources\McpResourceTokenValidationResource;
use Illuminate\Http\JsonResponse;

/**
 * MCP protected resource 向け access token 検証
 */
readonly class ValidateResourceAccessTokenController
{
    /**
     * @param ValidateMcpResourceAccessToken $validateToken 検証 Action
     */
    public function __construct(
        private ValidateMcpResourceAccessToken $validateToken,
    ) {}

    /**
     * Authorization Bearer と resource を検証する
     *
     * @param ValidateResourceAccessTokenRequest $request 検証要求
     */
    public function __invoke(ValidateResourceAccessTokenRequest $request): JsonResponse
    {
        $result = $this->validateToken->handle(
            $this->bearerToken($request->header('Authorization')),
            $request->string('resource')->toString(),
        );

        if ($result->hasErrorBody()) {
            return response()->json($result->errorBody, $result->status);
        }

        return response()->json(
            McpResourceTokenValidationResource::make($result)->resolve(),
            $result->status,
        );
    }

    /**
     * Authorization ヘッダーから Bearer を取り出す
     *
     * @param string|null $header Authorization
     */
    private function bearerToken(?string $header): ?string
    {
        if ($header === null || $header === '') {
            return null;
        }

        if (preg_match('/^Bearer\s+(\S+)$/i', trim($header), $matches) !== 1) {
            return null;
        }

        return $matches[1];
    }
}
