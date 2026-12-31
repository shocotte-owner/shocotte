<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Actions;

use App\Domain\McpOAuth\Dto\McpResourceTokenValidationResult;
use App\Domain\McpOAuth\Enums\McpHttpAuditKind;
use App\Domain\McpOAuth\Services\McpOAuthAuditService;
use App\Domain\McpOAuth\Services\McpOAuthResourceTokenValidationService;

/**
 * MCP HTTP 入口／Tool 監査を記録する
 */
readonly class RecordMcpHttpAudit
{
    /**
     * @param McpOAuthResourceTokenValidationService $validation Token 検証
     * @param McpOAuthAuditService                   $audit      監査書き込み
     */
    public function __construct(
        private McpOAuthResourceTokenValidationService $validation,
        private McpOAuthAuditService $audit,
    ) {}

    /**
     * Bearer を検証したうえで監査 1 件を書く
     *
     * @param McpHttpAuditKind $kind        入口／Tool
     * @param string|null      $accessToken Access token JWT
     * @param string|null      $resource    Canonical resource
     * @param string           $result      短い結果識別子
     * @param string|null      $toolName    Tool 名
     * @param integer|null     $subjectId   対象 id
     */
    public function handle(
        McpHttpAuditKind $kind,
        ?string $accessToken,
        ?string $resource,
        string $result,
        ?string $toolName = null,
        ?int $subjectId = null,
    ): McpResourceTokenValidationResult {
        $validated = $this->validation->validate($accessToken, $resource);
        if (! $validated->active) {
            return $validated;
        }

        $this->audit->recordHttpEvent(
            $kind,
            $validated,
            $result,
            $toolName,
            $subjectId,
        );

        return $validated;
    }
}
