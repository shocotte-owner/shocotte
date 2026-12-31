/**
 * テーマ契約 MCP（`/mcp/theme`、Streamable HTTP）
 * 有効化は `SHOCOTTE_THEME_MCP_ENABLED`、入口は OAuth と `SHOCOTTE_THEME_MCP_*`
 *（リポジトリ直下の `.env` または make のシェル変数／`web/.env` ではない）
 */
import { handleThemeMcpHttpRequest } from '../../../../scripts/theme-mcp/http';

/**
 * MCP Streamable HTTP（GET）
 *
 * @param request 受信リクエスト
 */
export async function GET(request: Request): Promise<Response> {
  return handleThemeMcpHttpRequest(request);
}

/**
 * MCP Streamable HTTP（POST）
 *
 * @param request 受信リクエスト
 */
export async function POST(request: Request): Promise<Response> {
  return handleThemeMcpHttpRequest(request);
}

/**
 * MCP Streamable HTTP（DELETE）
 *
 * @param request 受信リクエスト
 */
export async function DELETE(request: Request): Promise<Response> {
  return handleThemeMcpHttpRequest(request);
}
