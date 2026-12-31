/**
 * コンテンツ MCP の口アダプタ
 *
 * `SHOCOTTE_CONTENT_MCP_ENABLED=1` のときのみ窓口を開く（無効時は 404）
 * 開いたあとの Host／Origin／任意 IP／OAuth は `mcp-access` のコンテンツ設定に委譲する
 */

import {
  resolveMcpOAuthAccess,
  type McpOAuthAccess,
} from '../mcp-access/access';
import type { ContentMcpRequestAuth } from './requestContext';

/** コンテンツ MCP が有効か */
export function isContentMcpEnabled(): boolean {
  return process.env.SHOCOTTE_CONTENT_MCP_ENABLED === '1';
}

/**
 * 検証結果が OAuth auth か（Response ではないか）
 *
 * @param value assertContentMcpAccess の戻り値
 */
export function isContentMcpRequestAuth(
  value: Response | ContentMcpRequestAuth,
): value is ContentMcpRequestAuth {
  return !(value instanceof Response);
}

/**
 * コンテンツ MCP へのアクセスを検証する
 *
 * @param request 受信リクエスト
 * @returns 拒否時は Response、通過時は access token と scopes
 */
export async function assertContentMcpAccess(
  request: Request,
): Promise<Response | ContentMcpRequestAuth> {
  if (!isContentMcpEnabled()) {
    return new Response(null, { status: 404 });
  }

  const resolved = await resolveMcpOAuthAccess(request, {
    resourceKind: 'content',
  });
  if (resolved instanceof Response) {
    return resolved;
  }

  return toContentMcpAuth(resolved);
}

/**
 * 共有 OAuth access をコンテンツ文脈へ写す
 *
 * @param access 検証済み access
 */
function toContentMcpAuth(access: McpOAuthAccess): ContentMcpRequestAuth {
  return {
    accessToken: access.accessToken,
    scopes: [...access.scopes],
    userId: access.userId,
    clientId: access.clientId,
    grantId: access.grantId,
    resource: access.resource,
  };
}
