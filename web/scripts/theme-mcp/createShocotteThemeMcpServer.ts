/**
 * Shocotte テーマ契約 MCP サーバー定義（stdio / HTTP 共通）
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerThemeMcpResources } from './registerThemeMcpResources';
import { registerThemeMcpTools } from './registerThemeMcpTools';

/**
 * テーマ契約 MCP サーバーインスタンスを生成する
 */
export function createShocotteThemeMcpServer(): McpServer {
  const server = new McpServer(
    {
      name: 'shocotte-theme',
      version: '1.0.0',
    },
    // tools/call の配列要素とオブジェクトキーの上限。入力スキーマの最大より大きい
    { maxToolInputElements: 10_000 },
  );

  registerThemeMcpResources(server);
  registerThemeMcpTools(server);

  return server;
}
