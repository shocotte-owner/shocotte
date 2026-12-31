/**
 * コンテンツ MCP テスト用の RequestAuth 組み立て
 */
import type { ContentMcpRequestAuth } from '../../content-mcp/requestContext';
import { testMcpResource } from '../mcp-access/mcpAccessTestEnv';

/**
 * テスト用の検証済み access を返す
 *
 * @param scopes scope 識別子
 * @param accessToken Bearer（省略時 t）
 */
export function contentMcpTestAuth(
  scopes: string[],
  accessToken = 't',
): ContentMcpRequestAuth {
  return {
    accessToken,
    scopes,
    userId: '1',
    clientId: 'cursor-client-test',
    grantId: 'grant-test-1',
    resource: testMcpResource('content'),
  };
}
