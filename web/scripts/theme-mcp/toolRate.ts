/**
 * テーマ MCP Tool 実行前の回数枠消費と監査
 */
import { match } from 'ts-pattern';
import { recordMcpHttpAudit } from '../mcp-access/audit';
import { consumeMcpHttpRate } from '../mcp-access/rateLimit';
import { themeMcpOAuthAccessFromContext } from './requestContext';

/** テーマ Tool の text 応答形 */
type ThemeMcpToolResult = {
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
};

/**
 * Tool 実行前に rate を消費し、結果を短い識別子で監査する
 *
 * @param toolName Tool 名
 * @param run 業務本体
 */
export async function withThemeMcpToolRate(
  toolName: string,
  run: () => Promise<ThemeMcpToolResult> | ThemeMcpToolResult,
): Promise<ThemeMcpToolResult> {
  const rate = await consumeThemeToolRate();
  if (rate !== 'ok') {
    const error = match(rate)
      .with('rate_limited', () => 'rate_limited')
      .with('unauthorized', () => 'unauthorized')
      .with('unavailable', () => 'rate_unavailable')
      .exhaustive();
    await auditThemeTool(toolName, error);
    return themeToolError(error);
  }

  const result = await run();
  await auditThemeTool(toolName, result.isError === true ? 'error' : 'ok');

  return result;
}

/**
 * 文脈の Bearer／resource で tool 枠を消費する
 */
async function consumeThemeToolRate(): Promise<
  'ok' | 'rate_limited' | 'unauthorized' | 'unavailable'
> {
  const access = themeMcpOAuthAccessFromContext();
  if (access === null) {
    return 'unauthorized';
  }

  return consumeMcpHttpRate({
    accessToken: access.accessToken,
    resource: access.resource,
    kind: 'tool',
  });
}

/**
 * Tool 監査を Core へ送る
 *
 * @param toolName Tool 名
 * @param result 短い結果識別子
 */
async function auditThemeTool(toolName: string, result: string): Promise<void> {
  const access = themeMcpOAuthAccessFromContext();
  if (access === null) {
    return;
  }

  await recordMcpHttpAudit({
    accessToken: access.accessToken,
    resource: access.resource,
    kind: 'tool',
    result,
    toolName,
  });
}

/**
 * 短い識別子だけの Tool エラー
 *
 * @param error 識別子
 */
function themeToolError(error: string): ThemeMcpToolResult {
  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify({ error }, null, 2),
      },
    ],
    isError: true,
  };
}
