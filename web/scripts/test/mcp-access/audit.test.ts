/**
 * MCP HTTP 監査クライアントの Unit
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { recordMcpHttpAudit } from '../../mcp-access/audit';
import { testMcpResource } from './mcpAccessTestEnv';

describe('mcp-access/audit', () => {
  /** 成功時は /oauth/mcp-audit へ kind／result を送る */
  it('posts audit payload without token fields', async () => {
    const captured: { url: string; body: Record<string, unknown> } = {
      url: '',
      body: {},
    };

    await recordMcpHttpAudit({
      accessToken: 'secret-token',
      resource: testMcpResource('content'),
      kind: 'tool',
      result: 'ok',
      toolName: 'get_article',
      subjectId: 7,
      fetch: (async (input, init) => {
        captured.url = typeof input === 'string' ? input : String(input);
        captured.body = JSON.parse(String(init?.body ?? '{}')) as Record<
          string,
          unknown
        >;
        return new Response(null, { status: 204 });
      }) as typeof fetch,
    });

    assert.match(captured.url, /\/oauth\/mcp-audit$/);
    assert.equal(captured.body.kind, 'tool');
    assert.equal(captured.body.result, 'ok');
    assert.equal(captured.body.toolName, 'get_article');
    assert.equal(captured.body.subjectId, 7);
    assert.equal(captured.body.resource, testMcpResource('content'));
    assert.equal('token' in captured.body, false);
    assert.equal('accessToken' in captured.body, false);
  });

  /** fetch 失敗でも throw しない */
  it('swallows network errors', async () => {
    await recordMcpHttpAudit({
      accessToken: 'tok',
      resource: testMcpResource('theme'),
      kind: 'entry',
      result: 'ok',
      fetch: (async () => {
        throw new Error('network');
      }) as typeof fetch,
    });
  });
});
