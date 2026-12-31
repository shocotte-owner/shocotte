/**
 * MCP HTTP rate 消費クライアントの Unit
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  consumeMcpHttpRate,
  mcpEntryRateLimitedResponse,
} from '../../mcp-access/rateLimit';
import { testMcpResource } from './mcpAccessTestEnv';

describe('mcp-access/rateLimit', () => {
  /** 204 は ok */
  it('maps 204 to ok', async () => {
    const result = await consumeMcpHttpRate({
      accessToken: 'tok',
      resource: testMcpResource('content'),
      kind: 'entry',
      fetch: (async () => new Response(null, { status: 204 })) as typeof fetch,
    });
    assert.equal(result, 'ok');
  });

  /** 429 は rate_limited（入口は HTTP 429 のまま／validate の 503 写像とは別） */
  it('maps 429 to rate_limited', async () => {
    const result = await consumeMcpHttpRate({
      accessToken: 'tok',
      resource: testMcpResource('content'),
      kind: 'tool',
      fetch: (async () =>
        new Response(JSON.stringify({ error: 'rate_limited' }), {
          status: 429,
        })) as typeof fetch,
    });
    assert.equal(result, 'rate_limited');
  });

  /** ネットワーク失敗は unavailable */
  it('maps fetch failure to unavailable', async () => {
    const result = await consumeMcpHttpRate({
      accessToken: 'tok',
      resource: testMcpResource('content'),
      kind: 'entry',
      fetch: (async () => {
        throw new Error('network');
      }) as typeof fetch,
    });
    assert.equal(result, 'unavailable');
  });

  /** 入口超過応答は 429 */
  it('entry rate limited response is 429', () => {
    assert.equal(mcpEntryRateLimitedResponse().status, 429);
  });
});
