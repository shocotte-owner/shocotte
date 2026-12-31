import { extractWWWAuthenticateParams } from '@modelcontextprotocol/sdk/client/auth.js';
import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { handleContentMcpHttpRequest } from '../../content-mcp/http';
import {
  testMcpResource,
  testPublicSiteHost,
} from '../mcp-access/mcpAccessTestEnv';
import {
  mockCoreMcpRateConsume,
  mockCoreTokenValidation,
  restoreContentMcpEnv,
  setContentMcpEnv,
} from './contentMcpTestEnv';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  restoreContentMcpEnv();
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

/**
 * コンテンツ口向け initialize Request
 *
 * @param withBearer Bearer を付けるか
 */
function contentInitializeRequest(withBearer: boolean): Request {
  const headers: Record<string, string> = {
    host: testPublicSiteHost(),
    'content-type': 'application/json',
    accept: 'application/json, text/event-stream',
  };
  if (withBearer) {
    headers.authorization = 'Bearer oauth-access-token';
  }

  return new Request(testMcpResource('content'), {
    method: 'POST',
    headers,
    body: initializeBody(),
  });
}

describe('handleContentMcpHttpRequest', () => {
  /** 無効時は 404（initialize まで進まない） */
  it('returns 404 when content mcp is disabled', async () => {
    setContentMcpEnv({
      enabled: '0',
      allowedHosts: '127.0.0.1',
    });

    const response = await handleContentMcpHttpRequest(
      contentInitializeRequest(true),
    );
    assert.equal(response.status, 404);
  });

  /** Bearer 無しは 401 */
  it('returns 401 without bearer before initialize', async () => {
    setContentMcpEnv({
      enabled: '1',
      allowedHosts: '127.0.0.1',
    });

    const response = await handleContentMcpHttpRequest(
      contentInitializeRequest(false),
    );
    assert.equal(response.status, 401);
    const challenge = response.headers.get('www-authenticate') ?? '';
    assert.ok(challenge.startsWith('Bearer '));
    assert.equal(
      extractWWWAuthenticateParams(response).resourceMetadataUrl?.pathname,
      '/.well-known/oauth-protected-resource/mcp/content',
    );
  });

  /** initialize は shocotte-content で応答する */
  it('initialize returns shocotte-content', async () => {
    setContentMcpEnv({
      enabled: '1',
      allowedHosts: '127.0.0.1',
    });
    globalThis.fetch = mockCoreTokenValidation(200);

    const response = await handleContentMcpHttpRequest(
      contentInitializeRequest(true),
    );

    assert.equal(response.status, 200);

    const text = await response.text();
    assert.ok(text.length > 0, 'SSE body must not be empty');
    assert.match(text, /shocotte-content|protocolVersion/);
    assert.doesNotMatch(text, /shocotte-theme/);
  });

  /** 入口 rate 超過は 429（validate の 503 写像とは別） */
  it('returns 429 when entry rate is exceeded', async () => {
    setContentMcpEnv({
      enabled: '1',
      allowedHosts: '127.0.0.1',
    });
    globalThis.fetch = mockCoreMcpRateConsume(429);

    const response = await handleContentMcpHttpRequest(
      contentInitializeRequest(true),
    );
    assert.equal(response.status, 429);
  });
});
