<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Services;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\McpOAuth\Dto\McpResourceTokenValidationResult;
use App\Domain\McpOAuth\Enums\McpHttpAuditKind;
use Laravel\Passport\Client;
use Laravel\Passport\Passport;

/**
 * MCP OAuth／Tool 監査を activity_logs へ書く
 *
 * 本文・token は載せない（識別子と結果だけを context に残す）
 */
readonly class McpOAuthAuditService
{
    /**
     * @param ActivityLogWriteService $activityLogWrite 操作履歴書き込み
     */
    public function __construct(
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * 同意の許可を記録する
     *
     * @param integer      $userId   利用者 ID
     * @param string       $clientId Client id
     * @param string       $resource Canonical resource
     * @param list<string> $scopes   Scope 識別子
     */
    public function recordOAuthApproved(
        int $userId,
        string $clientId,
        string $resource,
        array $scopes,
    ): void {
        $this->write(
            action: 'mcp.oauth.approved',
            actorId: $userId,
            clientId: $clientId,
            grantId: null,
            resource: $resource,
            scopes: $scopes,
            result: 'ok',
        );
    }

    /**
     * 同意の拒否を記録する
     *
     * @param integer      $userId   利用者 ID
     * @param string       $clientId Client id
     * @param string       $resource Canonical resource
     * @param list<string> $scopes   Scope 識別子
     */
    public function recordOAuthDenied(
        int $userId,
        string $clientId,
        string $resource,
        array $scopes,
    ): void {
        $this->write(
            action: 'mcp.oauth.denied',
            actorId: $userId,
            clientId: $clientId,
            grantId: null,
            resource: $resource,
            scopes: $scopes,
            result: 'denied',
        );
    }

    /**
     * Grant 失効を記録する
     *
     * @param integer      $userId   利用者 ID
     * @param string       $clientId Client id
     * @param string       $grantId  Grant id
     * @param string       $resource Canonical resource
     * @param list<string> $scopes   Scope 識別子
     */
    public function recordOAuthRevoked(
        int $userId,
        string $clientId,
        string $grantId,
        string $resource,
        array $scopes,
    ): void {
        $this->write(
            action: 'mcp.oauth.revoked',
            actorId: $userId,
            clientId: $clientId,
            grantId: $grantId,
            resource: $resource,
            scopes: $scopes,
            result: 'ok',
        );
    }

    /**
     * 検証済み token による入口／Tool 監査を記録する
     *
     * @param McpHttpAuditKind                 $kind      入口／Tool
     * @param McpResourceTokenValidationResult $validated 検証成功結果
     * @param string                           $result    短い結果識別子
     * @param string|null                      $toolName  Tool 名（tool 時）
     * @param integer|null                     $subjectId 対象 id
     */
    public function recordHttpEvent(
        McpHttpAuditKind $kind,
        McpResourceTokenValidationResult $validated,
        string $result,
        ?string $toolName = null,
        ?int $subjectId = null,
    ): void {
        if (! $validated->active
            || $validated->userId === null
            || $validated->clientId === null
            || $validated->resource === null
        ) {
            return;
        }

        $actorId = (int) $validated->userId;
        if ($actorId < 1) {
            return;
        }

        $action = match ($kind) {
            McpHttpAuditKind::Entry => 'mcp.entry',
            McpHttpAuditKind::Tool => 'mcp.tool',
        };

        $this->write(
            action: $action,
            actorId: $actorId,
            clientId: $validated->clientId,
            grantId: $validated->grantId,
            resource: $validated->resource,
            scopes: $validated->scopes,
            result: $result,
            toolName: $kind === McpHttpAuditKind::Tool ? $toolName : null,
            subjectId: $subjectId,
        );
    }

    /**
     * activity_logs へ 1 件書く
     *
     * @param string       $action    操作識別子
     * @param integer      $actorId   利用者 ID
     * @param string       $clientId  Client id
     * @param string|null  $grantId   Grant id
     * @param string       $resource  Canonical resource
     * @param list<string> $scopes    Scope 識別子
     * @param string       $result    短い結果識別子
     * @param string|null  $toolName  Tool 名
     * @param integer|null $subjectId 対象 id
     */
    private function write(
        string $action,
        int $actorId,
        string $clientId,
        ?string $grantId,
        string $resource,
        array $scopes,
        string $result,
        ?string $toolName = null,
        ?int $subjectId = null,
    ): void {
        $context = [
            'clientId' => $clientId,
            'clientName' => $this->clientName($clientId),
            'grantId' => $grantId,
            'resource' => $resource,
            'scopes' => array_values(array_filter(
                $scopes,
                static fn (mixed $scope): bool => is_string($scope) && $scope !== '',
            )),
            'result' => $result,
        ];

        if ($toolName !== null && $toolName !== '') {
            $context['toolName'] = $toolName;
        }

        if ($subjectId !== null) {
            $context['subjectId'] = $subjectId;
        }

        $this->activityLogWrite->log(
            $action,
            null,
            $context,
            actorId: $actorId,
        );
    }

    /**
     * 登録済み client の表示名を返す
     *
     * @param string $clientId Client id
     */
    private function clientName(string $clientId): string
    {
        $client = Passport::client()->newQuery()->find($clientId);
        if (! $client instanceof Client) {
            return '';
        }

        return (string) $client->name;
    }
}
