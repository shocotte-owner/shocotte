/**
 * テーマ契約 MCP の口アダプタ
 *
 * `SHOCOTTE_THEME_MCP_ENABLED=1` のときのみ窓口を開く（無効時は 404）
 * 開いたあとの Host／Origin／任意 IP／OAuth は `mcp-access` のテーマ設定に委譲する
 */

import {
  resolveMcpOAuthAccess,
  type McpOAuthAccess,
} from '../mcp-access/access';

/** テーマ契約 MCP が有効か */
export function isThemeMcpEnabled(): boolean {
  return process.env.SHOCOTTE_THEME_MCP_ENABLED === '1';
}

/**
 * 検証結果が OAuth access か（Response ではないか）
 *
 * @param value assertThemeMcpAccess の戻り値
 */
export function isThemeMcpOAuthAccess(
  value: Response | McpOAuthAccess,
): value is McpOAuthAccess {
  return !(value instanceof Response);
}

/**
 * テーマ契約 MCP へのアクセスを検証する
 *
 * @param request 受信リクエスト
 * @returns 拒否時は Response、通過時は OAuth access
 */
export async function assertThemeMcpAccess(
  request: Request,
): Promise<Response | McpOAuthAccess> {
  if (!isThemeMcpEnabled()) {
    return new Response(null, { status: 404 });
  }

  return resolveMcpOAuthAccess(request, { resourceKind: 'theme' });
}
