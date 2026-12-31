/**
 * テーマ MCP 1 リクエスト分の OAuth access（Tool rate 用）
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import type { McpOAuthAccess } from '../mcp-access/access';

const storage = new AsyncLocalStorage<McpOAuthAccess>();

/**
 * 受信 OAuth access を Tool 実行範囲へ載せる
 *
 * @param access 入口で検証済みの access
 * @param run 実行する処理
 */
export function runWithThemeMcpOAuthAccess<T>(
  access: McpOAuthAccess,
  run: () => T,
): T {
  return storage.run(
    {
      accessToken: access.accessToken,
      scopes: [...access.scopes],
      userId: access.userId,
      clientId: access.clientId,
      grantId: access.grantId,
      resource: access.resource,
    },
    run,
  );
}

/**
 * 現在のリクエストに載っている OAuth access
 */
export function themeMcpOAuthAccessFromContext(): McpOAuthAccess | null {
  return storage.getStore() ?? null;
}
