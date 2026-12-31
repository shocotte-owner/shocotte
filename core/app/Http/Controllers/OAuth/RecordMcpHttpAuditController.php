<?php

declare(strict_types=1);

namespace App\Http\Controllers\OAuth;

use App\Domain\McpOAuth\Actions\RecordMcpHttpAudit;
use App\Http\Requests\OAuth\RecordMcpHttpAuditRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

/**
 * MCP HTTP 入口／Tool 監査の記録
 */
readonly class RecordMcpHttpAuditController
{
    /**
     * @param RecordMcpHttpAudit $recordAudit 監査 Action
     */
    public function __construct(
        private RecordMcpHttpAudit $recordAudit,
    ) {}

    /**
     * Authorization Bearer と監査入力で activity_logs に 1 件書く
     *
     * @param RecordMcpHttpAuditRequest $request 監査要求
     */
    public function __invoke(RecordMcpHttpAuditRequest $request): JsonResponse|Response
    {
        $subjectId = $request->input('subjectId');
        $result = $this->recordAudit->handle(
            $request->auditKind(),
            $this->bearerToken($request->header('Authorization')),
            $request->string('resource')->toString(),
            $request->string('result')->toString(),
            $request->filled('toolName') ? $request->string('toolName')->toString() : null,
            is_numeric($subjectId) ? (int) $subjectId : null,
        );

        if (! $result->active) {
            if ($result->hasErrorBody()) {
                return response()->json($result->errorBody, $result->status);
            }

            return response()->json(['error' => 'invalid_token'], $result->status);
        }

        return response()->noContent();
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
