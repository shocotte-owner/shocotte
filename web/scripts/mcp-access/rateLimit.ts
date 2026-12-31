/**
 * MCP HTTP 入口／Tool の Core 回数枠消費
 */
import { match } from 'ts-pattern';

/** Core mcp-rate/consume の結果 */
export type McpHttpRateConsumeResult =
  'ok' | 'rate_limited' | 'unauthorized' | 'unavailable';

/** 入口／Tool の種別 */
export type McpHttpRateKind = 'entry' | 'tool';

/**
 * Core の回数枠を 1 消費する
 *
 * @param input Bearer・resource・kind
 */
export async function consumeMcpHttpRate(input: {
  accessToken: string;
  resource: string;
  kind: McpHttpRateKind;
  coreOrigin?: string;
  fetch?: typeof fetch;
}): Promise<McpHttpRateConsumeResult> {
  const coreOrigin = normalizeOrigin(
    input.coreOrigin ?? process.env.CORE_ORIGIN ?? 'http://127.0.0.1:8000',
  );
  const fetchFn = input.fetch ?? fetch;

  let response: Response;
  try {
    response = await fetchFn(`${coreOrigin}/oauth/mcp-rate/consume`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${input.accessToken}`,
        accept: 'application/json',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        kind: input.kind,
        resource: input.resource,
      }),
      cache: 'no-store',
    });
  } catch {
    return 'unavailable';
  }

  return match(response.status)
    .with(204, () => 'ok' as const)
    .with(429, () => 'rate_limited' as const)
    .with(401, () => 'unauthorized' as const)
    .otherwise(() => 'unavailable' as const);
}

/**
 * 入口超過時の HTTP 応答（429）
 */
export function mcpEntryRateLimitedResponse(): Response {
  return new Response('Too Many Requests', {
    status: 429,
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
}

/**
 * origin 末尾スラッシュを除く
 *
 * @param origin Core origin
 */
function normalizeOrigin(origin: string): string {
  return origin.replace(/\/+$/, '');
}
