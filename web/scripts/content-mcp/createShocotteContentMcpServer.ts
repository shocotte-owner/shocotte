/**
 * Shocotte コンテンツ MCP サーバー定義（HTTP 共通）
 *
 * 記事・固定ページ Tool は registerContentMcpTools
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerContentMcpResources } from './registerContentMcpResources';
import { registerContentMcpTools } from './registerContentMcpTools';

/** コンテンツ MCP の server name（テーマ口と別） */
export const CONTENT_MCP_SERVER_NAME = 'shocotte-content';

/**
 * コンテンツ MCP サーバーインスタンスを生成する
 */
export function createShocotteContentMcpServer(): McpServer {
  const server = new McpServer(
    {
      name: CONTENT_MCP_SERVER_NAME,
      version: '1.0.0',
    },
    // tools/call の配列要素とオブジェクトキーの上限。入力スキーマの最大より大きい
    { maxToolInputElements: 10_000 },
  );

  registerContentMcpResources(server);
  registerContentMcpTools(server);

  return server;
}
