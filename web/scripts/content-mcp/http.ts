/**
 * コンテンツ MCP の Streamable HTTP ハンドラ（設置 Shocotte 公開窓口）
 *
 * ストリーム完了後の close 順はテーマ口と同型（即 close すると SSE が空になる）
 */
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { match } from 'ts-pattern';
import { recordMcpHttpAudit } from '../mcp-access/audit';
import {
  consumeMcpHttpRate,
  mcpEntryRateLimitedResponse,
} from '../mcp-access/rateLimit';
import { wrapReadableStreamWithCleanup } from '../mcp-http/wrapReadableStreamWithCleanup';
import { assertContentMcpAccess, isContentMcpRequestAuth } from './access';
import { createShocotteContentMcpServer } from './createShocotteContentMcpServer';
import { runWithContentMcpAuth } from './requestContext';

/**
 * `/mcp/content` への HTTP リクエストを処理する
 *
 * @param request 受信リクエスト
 */
export async function handleContentMcpHttpRequest(
  request: Request,
): Promise<Response> {
  const access = await assertContentMcpAccess(request);
  if (!isContentMcpRequestAuth(access)) {
    return access;
  }

  const entryRate = await consumeMcpHttpRate({
    accessToken: access.accessToken,
    resource: access.resource,
    kind: 'entry',
  });
  await recordMcpHttpAudit({
    accessToken: access.accessToken,
    resource: access.resource,
    kind: 'entry',
    result: entryRate === 'ok' ? 'ok' : entryRate,
  });
  const entryDenied = mapContentEntryRate(entryRate);
  if (entryDenied !== null) {
    return entryDenied;
  }

  return runWithContentMcpAuth(access, () =>
    handleContentMcpAuthorizedRequest(request),
  );
}

/**
 * 入口 rate 結果を HTTP 応答へ写す（超過は 429）
 *
 * @param rate Core 消費結果
 */
function mapContentEntryRate(
  rate: Awaited<ReturnType<typeof consumeMcpHttpRate>>,
): Response | null {
  return match(rate)
    .with('ok', () => null)
    .with('rate_limited', () => mcpEntryRateLimitedResponse())
    .with('unauthorized', () => new Response(null, { status: 401 }))
    .with('unavailable', () => new Response(null, { status: 503 }))
    .exhaustive();
}

/**
 * 認証済みリクエストで MCP サーバーを動かす
 *
 * @param request 受信リクエスト
 */
async function handleContentMcpAuthorizedRequest(
  request: Request,
): Promise<Response> {
  const server = createShocotteContentMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  await server.connect(transport);

  const response = await transport.handleRequest(request);

  return deferContentMcpCleanup(response, transport, server);
}

/**
 * Response のストリーム完了後に transport / server を閉じる
 *
 * @param response transport が返した Response
 * @param transport リクエスト用 transport
 * @param server 接続済み MCP サーバー
 */
function deferContentMcpCleanup(
  response: Response,
  transport: WebStandardStreamableHTTPServerTransport,
  server: McpServer,
): Response {
  const cleanup = createMcpSessionCleanup(transport, server);

  if (response.body === null) {
    void cleanup();
    return response;
  }

  return new Response(wrapReadableStreamWithCleanup(response.body, cleanup), {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

/**
 * transport / server を閉じる cleanup 関数を生成する
 *
 * @param transport リクエスト用 transport
 * @param server 接続済み MCP サーバー
 */
function createMcpSessionCleanup(
  transport: WebStandardStreamableHTTPServerTransport,
  server: McpServer,
): () => Promise<void> {
  return async function cleanupMcpSession(): Promise<void> {
    await transport.close();
    await server.close();
  };
}
