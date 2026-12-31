<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Actions;

use App\Domain\McpOAuth\Dto\McpResourceTokenValidationResult;
use App\Domain\McpOAuth\Services\McpOAuthResourceTokenValidationService;

/**
 * MCP protected resource 向け access token を検証する
 */
readonly class ValidateMcpResourceAccessToken
{
    /**
     * @param McpOAuthResourceTokenValidationService $validation 検証サービス
     */
    public function __construct(
        private McpOAuthResourceTokenValidationService $validation,
    ) {}

    /**
     * Bearer access token と期待 resource を検証する
     *
     * @param string|null $accessToken      Access token JWT
     * @param string|null $expectedResource Canonical resource
     */
    public function handle(
        ?string $accessToken,
        ?string $expectedResource,
    ): McpResourceTokenValidationResult {
        return $this->validation->validate($accessToken, $expectedResource);
    }
}
