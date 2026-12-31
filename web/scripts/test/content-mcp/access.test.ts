import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
  assertContentMcpAccess,
  isContentMcpEnabled,
  isContentMcpRequestAuth,
} from '../../content-mcp/access';
import {
  testMcpResource,
  testPublicSiteHost,
} from '../mcp-access/mcpAccessTestEnv';
import {
  contentRequest,
  foreignHostContentRequest,
  mockCoreTokenValidation,
  restoreContentMcpEnv,
  setContentMcpEnv,
} from './contentMcpTestEnv';

afterEach(() => {
  restoreContentMcpEnv();
});

describe('content-mcp/access enabled', () => {
  /** 無効時は enabled=false */
  it('is disabled unless SHOCOTTE_CONTENT_MCP_ENABLED is 1', () => {
    setContentMcpEnv({});
    assert.equal(isContentMcpEnabled(), false);

    setContentMcpEnv({ enabled: '0' });
    assert.equal(isContentMcpEnabled(), false);

    setContentMcpEnv({ enabled: '1' });
    assert.equal(isContentMcpEnabled(), true);
  });
});

describe('content-mcp/access assertContentMcpAccess', () => {
  /** 無効時は 404（共有ゲートより先） */
  it('returns 404 when disabled even with valid bearer', async () => {
    setContentMcpEnv({
      enabled: '0',
      allowedHosts: '127.0.0.1',
    });
    const response = await assertContentMcpAccess(contentRequest());
    assert.ok(response instanceof Response);
    assert.equal(response.status, 404);
  });

  /** 有効＋共有ゲート通過（Core モック） */
  it('returns auth with scopes when enabled and shared access passes', async () => {
    setContentMcpEnv({
      enabled: '1',
      allowedHosts: '127.0.0.1',
    });
    const originalFetch = globalThis.fetch;
    globalThis.fetch = mockCoreTokenValidation(
      200,
      ['mcp:content:read', 'mcp:content:write'],
      testMcpResource('content'),
    );
    try {
      const result = await assertContentMcpAccess(contentRequest());
      assert.equal(isContentMcpRequestAuth(result), true);
      if (!isContentMcpRequestAuth(result)) {
        return;
      }

      assert.equal(typeof result.accessToken, 'string');
      assert.deepEqual(result.scopes, [
        'mcp:content:read',
        'mcp:content:write',
      ]);
      assert.equal(result.userId, '1');
      assert.equal(result.clientId, 'cursor-client-test');
      assert.equal(result.grantId, 'grant-test-1');
      assert.equal(result.resource, testMcpResource('content'));
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  /** 有効でも Bearer 無しは 401 */
  it('returns 401 without bearer', async () => {
    setContentMcpEnv({
      enabled: '1',
      allowedHosts: '127.0.0.1',
    });
    const response = await assertContentMcpAccess(
      new Request(testMcpResource('content'), {
        headers: { host: testPublicSiteHost() },
      }),
    );
    assert.ok(response instanceof Response);
    assert.equal(response.status, 401);
  });

  /** 許可外 Host は 403 */
  it('returns 403 for disallowed host', async () => {
    setContentMcpEnv({
      enabled: '1',
      allowedHosts: 'allowed.example',
    });
    const response = await assertContentMcpAccess(foreignHostContentRequest());
    assert.ok(response instanceof Response);
    assert.equal(response.status, 403);
  });
});
