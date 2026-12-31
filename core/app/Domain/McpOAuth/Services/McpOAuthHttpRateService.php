<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Services;

use App\Domain\McpOAuth\Dto\McpHttpRateConsumeResult;
use App\Domain\McpOAuth\Dto\McpResourceTokenValidationResult;
use App\Domain\McpOAuth\Enums\McpHttpRateKind;
use Illuminate\Contracts\Config\Repository;
use Illuminate\Support\Facades\RateLimiter;

/**
 * MCP HTTP 入口・Tool の回数制限
 */
readonly class McpOAuthHttpRateService
{
    /**
     * @param McpOAuthResourceTokenValidationService $validation Token 検証
     * @param Repository                             $config     設定
     */
    public function __construct(
        private McpOAuthResourceTokenValidationService $validation,
        private Repository $config,
    ) {}

    /**
     * Bearer を検証したうえで入口または Tool の枠を 1 消費する
     *
     * @param McpHttpRateKind $kind        Entry／Tool
     * @param string|null     $accessToken Access token JWT
     * @param string|null     $resource    Canonical resource
     * @param string|null     $clientIp    送信元 IP（Bearer 無し用）
     */
    public function consume(
        McpHttpRateKind $kind,
        ?string $accessToken,
        ?string $resource,
        ?string $clientIp,
    ): McpHttpRateConsumeResult {
        if ($accessToken === null || $accessToken === '') {
            return $this->consumeWithoutBearer($kind, $clientIp);
        }

        $validated = $this->validation->validate($accessToken, $resource);
        if (! $validated->active) {
            return $this->rejectedFromValidation($validated);
        }

        $key = $this->identityRateKey($kind, $accessToken, $validated->grantId);
        $maxAttempts = max(1, (int) $this->config->get(
            'mcp_oauth.mcpHttpRate.perIdentityPerMinute',
            120,
        ));

        if (RateLimiter::tooManyAttempts($key, $maxAttempts)) {
            return McpHttpRateConsumeResult::tooManyRequests();
        }

        RateLimiter::hit($key, 60);

        return McpHttpRateConsumeResult::allowed();
    }

    /**
     * Bearer 無しは IP 枠を消費してから 401
     *
     * @param McpHttpRateKind $kind     Entry／Tool
     * @param string|null     $clientIp 送信元 IP
     */
    private function consumeWithoutBearer(
        McpHttpRateKind $kind,
        ?string $clientIp,
    ): McpHttpRateConsumeResult {
        $ip = is_string($clientIp) && $clientIp !== '' ? $clientIp : 'unknown';
        $prefix = $this->kindPrefix($kind);
        $key = $prefix.':ip:'.$ip;
        $maxAttempts = max(1, (int) $this->config->get(
            'mcp_oauth.mcpHttpRate.perIpWithoutTokenPerMinute',
            60,
        ));

        if (RateLimiter::tooManyAttempts($key, $maxAttempts)) {
            return McpHttpRateConsumeResult::tooManyRequests();
        }

        RateLimiter::hit($key, 60);

        return McpHttpRateConsumeResult::rejected(
            401,
            ['error' => 'invalid_token'],
        );
    }

    /**
     * 検証失敗を rate 結果へ写す（枠は消費しない）
     *
     * @param McpResourceTokenValidationResult $validated 検証結果
     */
    private function rejectedFromValidation(
        McpResourceTokenValidationResult $validated,
    ): McpHttpRateConsumeResult {
        $body = $validated->errorBody ?? ['error' => 'invalid_token'];

        return McpHttpRateConsumeResult::rejected($validated->status, $body);
    }

    /**
     * grant／token 識別子の枠キー
     *
     * @param McpHttpRateKind $kind        種別
     * @param string          $accessToken Access token
     * @param string|null     $grantId     Grant id
     */
    private function identityRateKey(
        McpHttpRateKind $kind,
        string $accessToken,
        ?string $grantId,
    ): string {
        $prefix = $this->kindPrefix($kind);
        if (is_string($grantId) && $grantId !== '') {
            return $prefix.':id:grant:'.$grantId;
        }

        return $prefix.':id:token:'.hash('sha256', $accessToken);
    }

    /**
     * 種別プレフィックス
     *
     * @param McpHttpRateKind $kind 種別
     */
    private function kindPrefix(McpHttpRateKind $kind): string
    {
        return match ($kind) {
            McpHttpRateKind::Entry => 'mcp-entry',
            McpHttpRateKind::Tool => 'mcp-tool',
        };
    }
}
