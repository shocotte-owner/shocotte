import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
  assertThemeMcpAccess,
  isThemeMcpEnabled,
  isThemeMcpOAuthAccess,
} from '../../theme-mcp/access';
import {
  testMcpResource,
  testPublicSiteHost,
} from '../mcp-access/mcpAccessTestEnv';
import {
  foreignHostRequest,
  mockCoreTokenValidation,
  restoreThemeMcpEnv,
  setThemeMcpEnv,
  themeRequest,
} from './themeMcpTestEnv';

afterEach(() => {
  restoreThemeMcpEnv();
});

describe('theme-mcp/access enabled', () => {
  /** 無効時は enabled=false */
  it('is disabled unless SHOCOTTE_THEME_MCP_ENABLED is 1', () => {
    setThemeMcpEnv({});
    assert.equal(isThemeMcpEnabled(), false);

    setThemeMcpEnv({ enabled: '0' });
    assert.equal(isThemeMcpEnabled(), false);

    setThemeMcpEnv({ enabled: '1' });
    assert.equal(isThemeMcpEnabled(), true);
  });
});

describe('theme-mcp/access assertThemeMcpAccess', () => {
  /** 無効時は 404（共有ゲートより先） */
  it('returns 404 when disabled even with valid bearer', async () => {
    setThemeMcpEnv({
      enabled: '0',
      allowedHosts: '127.0.0.1',
    });
    const response = await assertThemeMcpAccess(themeRequest());
    assert.ok(response instanceof Response);
    assert.equal(response.status, 404);
  });

  /** 有効＋共有ゲート通過（Core モック） */
  it('returns oauth access when enabled and shared access passes', async () => {
    setThemeMcpEnv({
      enabled: '1',
      allowedHosts: '127.0.0.1',
    });
    const originalFetch = globalThis.fetch;
    globalThis.fetch = mockCoreTokenValidation(200);
    try {
      const access = await assertThemeMcpAccess(themeRequest());
      assert.ok(isThemeMcpOAuthAccess(access));
      assert.equal(access.accessToken, 'oauth-access-token');
      assert.equal(access.grantId, 'grant-test-1');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  /** 有効でも Bearer 無しは 401 */
  it('returns 401 without bearer even when optional ip would match', async () => {
    setThemeMcpEnv({
      enabled: '1',
      allowedHosts: '127.0.0.1',
      allowedIps: '203.0.113.10',
    });
    const response = await assertThemeMcpAccess(
      new Request(testMcpResource('theme'), {
        headers: {
          host: testPublicSiteHost(),
          'x-forwarded-for': '203.0.113.10',
        },
      }),
    );
    assert.ok(response instanceof Response);
    assert.equal(response.status, 401);
  });

  /** 許可外 Host は 403 */
  it('returns 403 for disallowed host', async () => {
    setThemeMcpEnv({
      enabled: '1',
      allowedHosts: 'allowed.example',
    });
    const response = await assertThemeMcpAccess(foreignHostRequest());
    assert.ok(response instanceof Response);
    assert.equal(response.status, 403);
  });
});
