<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Actions;

use App\Domain\McpOAuth\Dto\McpHttpRateConsumeResult;
use App\Domain\McpOAuth\Enums\McpHttpRateKind;
use App\Domain\McpOAuth\Services\McpOAuthHttpRateService;

/**
 * MCP HTTP 入口／Tool の回数枠を 1 消費する
 */
readonly class ConsumeMcpHttpRate
{
    /**
     * @param McpOAuthHttpRateService $rates 回数制限
     */
    public function __construct(
        private McpOAuthHttpRateService $rates,
    ) {}

    /**
     * Bearer と resource を検証したうえで枠を消費する
     *
     * @param McpHttpRateKind $kind        Entry／Tool
     * @param string|null     $accessToken Access token JWT
     * @param string|null     $resource    Canonical resource
     * @param string|null     $clientIp    送信元 IP
     */
    public function handle(
        McpHttpRateKind $kind,
        ?string $accessToken,
        ?string $resource,
        ?string $clientIp,
    ): McpHttpRateConsumeResult {
        return $this->rates->consume($kind, $accessToken, $resource, $clientIp);
    }
}
