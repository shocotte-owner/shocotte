/**
 * MCP HTTP 入口／Tool の Core 監査記録
 */
export type McpHttpAuditKind = 'entry' | 'tool';

/**
 * Core の activity_logs へ監査 1 件を送る（失敗しても呼び出し側を止めない）
 *
 * @param input Bearer・resource・結果（本文・token は送らない）
 */
export async function recordMcpHttpAudit(input: {
  accessToken: string;
  resource: string;
  kind: McpHttpAuditKind;
  result: string;
  toolName?: string;
  subjectId?: number | null;
  coreOrigin?: string;
  fetch?: typeof fetch;
}): Promise<void> {
  const coreOrigin = normalizeOrigin(
    input.coreOrigin ?? process.env.CORE_ORIGIN ?? 'http://127.0.0.1:8000',
  );
  const fetchFn = input.fetch ?? fetch;
  const body: {
    kind: McpHttpAuditKind;
    resource: string;
    result: string;
    toolName?: string;
    subjectId?: number;
  } = {
    kind: input.kind,
    resource: input.resource,
    result: input.result,
  };

  if (input.toolName !== undefined && input.toolName !== '') {
    body.toolName = input.toolName;
  }

  if (
    typeof input.subjectId === 'number' &&
    Number.isInteger(input.subjectId) &&
    input.subjectId >= 1
  ) {
    body.subjectId = input.subjectId;
  }

  try {
    await fetchFn(`${coreOrigin}/oauth/mcp-audit`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${input.accessToken}`,
        accept: 'application/json',
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    });
  } catch {
    // 監査失敗で MCP 応答を止めない
  }
}

/**
 * origin 末尾スラッシュを除く
 *
 * @param origin Core origin
 */
function normalizeOrigin(origin: string): string {
  return origin.replace(/\/+$/, '');
}
