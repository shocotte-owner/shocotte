import { extractWWWAuthenticateParams } from '@modelcontextprotocol/sdk/client/auth.js';
import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { handleThemeMcpHttpRequest } from '../../theme-mcp/http';
import {
  testMcpResource,
  testPublicSiteHost,
} from '../mcp-access/mcpAccessTestEnv';
import {
  mockCoreMcpRateConsume,
  mockCoreTokenValidation,
  restoreThemeMcpEnv,
  setThemeMcpEnv,
} from './themeMcpTestEnv';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  restoreThemeMcpEnv();
});

/**
 * initialize 用の JSON-RPC 本文
 */
function initializeBody(): string {
  return JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'test', version: '1.0' },
    },
  });
}

describe('handleThemeMcpHttpRequest', () => {
  /** initialize の SSE 本文が空にならない（close 順序の回帰） */
  it('initialize の SSE 本文が空にならない', async () => {
    setThemeMcpEnv({
      enabled: '1',
      allowedHosts: '127.0.0.1',
    });
    globalThis.fetch = mockCoreTokenValidation(200);

    const response = await handleThemeMcpHttpRequest(
      new Request(testMcpResource('theme'), {
        method: 'POST',
        headers: {
          host: testPublicSiteHost(),
          authorization: 'Bearer oauth-access-token',
          'content-type': 'application/json',
          accept: 'application/json, text/event-stream',
        },
        body: initializeBody(),
      }),
    );

    assert.equal(response.status, 200);

    const text = await response.text();
    assert.ok(text.length > 0, 'SSE body must not be empty');
    assert.match(text, /shocotte-theme|protocolVersion/);
  });

  /** Bearer 無しは initialize まで進まない */
  it('returns 401 without bearer before initialize', async () => {
    setThemeMcpEnv({
      enabled: '1',
      allowedHosts: '127.0.0.1',
    });

    const response = await handleThemeMcpHttpRequest(
      new Request(testMcpResource('theme'), {
        method: 'POST',
        headers: {
          host: testPublicSiteHost(),
          'content-type': 'application/json',
          accept: 'application/json, text/event-stream',
        },
        body: initializeBody(),
      }),
    );

    assert.equal(response.status, 401);
    const challenge = response.headers.get('www-authenticate') ?? '';
    assert.ok(challenge.startsWith('Bearer '));
    assert.equal(
      extractWWWAuthenticateParams(response).resourceMetadataUrl?.pathname,
      '/.well-known/oauth-protected-resource/mcp/theme',
    );
  });

  /** 入口 rate 超過は 429 */
  it('returns 429 when entry rate is exceeded', async () => {
    setThemeMcpEnv({
      enabled: '1',
      allowedHosts: '127.0.0.1',
    });
    globalThis.fetch = mockCoreMcpRateConsume(429);

    const response = await handleThemeMcpHttpRequest(
      new Request(testMcpResource('theme'), {
        method: 'POST',
        headers: {
          host: testPublicSiteHost(),
          authorization: 'Bearer oauth-access-token',
          'content-type': 'application/json',
          accept: 'application/json, text/event-stream',
        },
        body: initializeBody(),
      }),
    );

    assert.equal(response.status, 429);
  });
});
