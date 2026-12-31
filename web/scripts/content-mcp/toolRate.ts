/**
 * コンテンツ MCP Tool 実行前の回数枠消費と監査
 */
import { match } from 'ts-pattern';
import { recordMcpHttpAudit } from '../mcp-access/audit';
import { consumeMcpHttpRate } from '../mcp-access/rateLimit';
import { contentMcpToolResult, type ContentMcpToolPayload } from './handlers';
import {
  contentMcpAccessTokenFromContext,
  contentMcpIdentityFromContext,
} from './requestContext';

/**
 * Tool 実行前に rate を消費し、結果を短い識別子で監査する
 *
 * @param toolName Tool 名
 * @param run 業務本体
 * @param subjectId 対象 id（無いときは省略）
 */
export async function withContentMcpToolRate(
  toolName: string,
  run: () => Promise<ContentMcpToolPayload>,
  subjectId?: number | null,
): Promise<ReturnType<typeof contentMcpToolResult>> {
  const rate = await consumeContentToolRate();
  if (rate !== 'ok') {
    const error = match(rate)
      .with('rate_limited', () => 'rate_limited')
      .with('unauthorized', () => 'unauthorized')
      .with('unavailable', () => 'rate_unavailable')
      .exhaustive();
    await auditContentTool(toolName, error, subjectId);
    return contentMcpToolResult({ ok: false, error });
  }

  const payload = await run();
  await auditContentTool(
    toolName,
    payload.ok ? 'ok' : (payload.error ?? 'error'),
    subjectId,
  );

  return contentMcpToolResult(payload);
}

/**
 * 文脈の Bearer／resource で tool 枠を消費する
 */
async function consumeContentToolRate(): Promise<
  'ok' | 'rate_limited' | 'unauthorized' | 'unavailable'
> {
  const token = contentMcpAccessTokenFromContext();
  const identity = contentMcpIdentityFromContext();
  if (token === null || identity === null) {
    return 'unauthorized';
  }

  return consumeMcpHttpRate({
    accessToken: token,
    resource: identity.resource,
    kind: 'tool',
  });
}

/**
 * Tool 監査を Core へ送る
 *
 * @param toolName Tool 名
 * @param result 短い結果識別子
 * @param subjectId 対象 id
 */
async function auditContentTool(
  toolName: string,
  result: string,
  subjectId?: number | null,
): Promise<void> {
  const token = contentMcpAccessTokenFromContext();
  const identity = contentMcpIdentityFromContext();
  if (token === null || identity === null) {
    return;
  }

  await recordMcpHttpAudit({
    accessToken: token,
    resource: identity.resource,
    kind: 'tool',
    result,
    toolName,
    subjectId,
  });
}
