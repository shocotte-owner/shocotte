#!/usr/bin/env node
/**
 * テーマ契約 MCP（stdio／ローカル検証・エディタ接続用）
 * 設置環境の HTTP 窓口は `/mcp/theme` を参照
 */
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createShocotteThemeMcpServer } from './createShocotteThemeMcpServer';

/** MCP サーバーを stdio で起動する */
async function main(): Promise<void> {
  const server = createShocotteThemeMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error: unknown) => {
  console.error('shocotte-theme MCP server error:', error);
  process.exit(1);
});
