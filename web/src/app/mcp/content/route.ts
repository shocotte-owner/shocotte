/**
 * コンテンツ MCP（`/mcp/content`、Streamable HTTP）
 * 有効化は `SHOCOTTE_CONTENT_MCP_ENABLED`、入口は OAuth と `SHOCOTTE_CONTENT_MCP_*`
 *（リポジトリ直下の `.env` または make のシェル変数／`web/.env` ではない）
 */
import { handleContentMcpHttpRequest } from '../../../../scripts/content-mcp/http';

/**
 * MCP Streamable HTTP（GET）
 *
 * @param request 受信リクエスト
 */
export async function GET(request: Request): Promise<Response> {
  return handleContentMcpHttpRequest(request);
}

/**
 * MCP Streamable HTTP（POST）
 *
 * @param request 受信リクエスト
 */
export async function POST(request: Request): Promise<Response> {
  return handleContentMcpHttpRequest(request);
}

/**
 * MCP Streamable HTTP（DELETE）
 *
 * @param request 受信リクエスト
 */
export async function DELETE(request: Request): Promise<Response> {
  return handleContentMcpHttpRequest(request);
}
