import { extractWWWAuthenticateParams } from '@modelcontextprotocol/sdk/client/auth.js';
import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
  assertMcpAccess,
  extractBearerToken,
  isHostAllowed,
  isIpAllowed,
  isOriginAllowed,
  parseCommaSeparatedEnv,
  parseMcpAllowedHosts,
  parseMcpAllowedIps,
  parseMcpAllowedOrigins,
  protectedResourceMetadataUrl,
  resolveClientIp,
} from '../../mcp-access/access';
import {
  allowedRequest,
  foreignHostRequest,
  mockCoreTokenValidation,
  restoreMcpAccessEnv,
  setMcpEnv,
  setMcpResourceEnv,
  testMcpResource,
  testPublicSiteHost,
  testPublicSiteOrigin,
} from './mcpAccessTestEnv';

afterEach(() => {
  restoreMcpAccessEnv();
});

describe('mcp-access/parse', () => {
  /** カンマ区切りをトリムする */
  it('parseCommaSeparatedEnv trims and drops empties', () => {
    assert.deepEqual(parseCommaSeparatedEnv(undefined), []);
    assert.deepEqual(parseCommaSeparatedEnv('  ,  '), []);
    assert.deepEqual(parseCommaSeparatedEnv(' a , b '), ['a', 'b']);
  });

  /** Host は公開サイト URL から取り、小文字・ポート無し */
  it('parseMcpAllowedHosts uses the public site URL host', () => {
    setMcpEnv({ allowedHosts: 'https://Example.COM:443' });
    assert.deepEqual(parseMcpAllowedHosts(), ['example.com']);
  });

  /** 公開 URL がループバックなら 127.0.0.1 と localhost を両方許す */
  it('parseMcpAllowedHosts allows both loopback names', () => {
    setMcpEnv({ allowedHosts: testPublicSiteOrigin() });
    assert.deepEqual(parseMcpAllowedHosts(), [
      '127.0.0.1',
      'localhost',
      '[::1]',
    ]);
  });

  /** Origin / IP のパース */
  it('parses origins and ips from env', () => {
    setMcpEnv({
      allowedOrigins: 'https://app.example',
      allowedIps: '10.0.0.0/8',
    });
    assert.deepEqual(parseMcpAllowedOrigins('content'), [
      'https://app.example',
    ]);
    assert.deepEqual(parseMcpAllowedIps('content'), ['10.0.0.0/8']);
  });

  /** Origin / IP は MCP ごと。Host は公開サイト URL で共通 */
  it('keeps theme and content origin and ip lists independent', () => {
    setMcpEnv({ allowedHosts: 'https://example.com' });
    setMcpResourceEnv('theme', {
      allowedOrigins: 'https://theme.example',
      allowedIps: '203.0.113.10',
    });
    setMcpResourceEnv('content', {
      allowedOrigins: 'https://content.example',
      allowedIps: '198.51.100.1',
    });

    assert.deepEqual(parseMcpAllowedHosts(), ['example.com']);
    assert.deepEqual(parseMcpAllowedOrigins('theme'), [
      'https://theme.example',
    ]);
    assert.deepEqual(parseMcpAllowedIps('theme'), ['203.0.113.10']);
    assert.deepEqual(parseMcpAllowedHosts(), ['example.com']);
    assert.deepEqual(parseMcpAllowedOrigins('content'), [
      'https://content.example',
    ]);
    assert.deepEqual(parseMcpAllowedIps('content'), ['198.51.100.1']);
  });
});

describe('mcp-access/ip-and-host', () => {
  /** CIDR と完全一致 */
  it('isIpAllowed matches exact ip and ipv4 cidr', () => {
    assert.equal(isIpAllowed('203.0.113.10', ['203.0.113.10']), true);
    assert.equal(isIpAllowed('203.0.113.11', ['203.0.113.10']), false);
    assert.equal(isIpAllowed('10.1.2.3', ['10.0.0.0/8']), true);
    assert.equal(isIpAllowed('11.0.0.1', ['10.0.0.0/8']), false);
  });

  /** Host 許可 */
  it('isHostAllowed compares normalized host', () => {
    const request = new Request('http://example.com:3000/mcp', {
      headers: { host: 'Example.COM:3000' },
    });
    assert.equal(isHostAllowed(request, ['example.com']), true);
    assert.equal(isHostAllowed(request, ['other.example']), false);
    assert.equal(isHostAllowed(request, []), false);
  });
});

describe('mcp-access/origin-bearer-ip', () => {
  /** Origin 無しはスキップ、ありは完全一致 */
  it('isOriginAllowed skips missing origin and matches list', () => {
    assert.equal(
      isOriginAllowed(new Request('http://127.0.0.1/mcp'), ['https://app']),
      true,
    );
    assert.equal(
      isOriginAllowed(
        new Request('http://127.0.0.1/mcp', {
          headers: { origin: 'https://app' },
        }),
        ['https://app'],
      ),
      true,
    );
    assert.equal(
      isOriginAllowed(
        new Request('http://127.0.0.1/mcp', {
          headers: { origin: 'https://evil' },
        }),
        ['https://app'],
      ),
      false,
    );
  });

  /** Bearer 抽出 */
  it('extractBearerToken reads Authorization Bearer', () => {
    assert.equal(extractBearerToken(allowedRequest()), 'oauth-access-token');
    assert.equal(
      extractBearerToken(
        new Request('http://127.0.0.1/mcp', {
          headers: { authorization: 'Basic x' },
        }),
      ),
      null,
    );
  });

  /** metadata URL */
  it('builds protected resource metadata url', () => {
    assert.equal(
      protectedResourceMetadataUrl('theme', testPublicSiteOrigin()),
      `${testPublicSiteOrigin()}/.well-known/oauth-protected-resource/mcp/theme`,
    );
  });

  /** X-Forwarded-For の先頭 */
  it('resolveClientIp prefers the first X-Forwarded-For hop', () => {
    setMcpEnv({});
    const request = new Request('https://example.com/mcp', {
      headers: { 'x-forwarded-for': '203.0.113.5, 10.0.0.1' },
    });
    assert.equal(resolveClientIp(request), '203.0.113.5');
  });

  /** trust 時はループバック Host → 127.0.0.1 */
  it('resolveClientIp treats loopback host as 127.0.0.1 when trust flag is set', () => {
    setMcpEnv({ trustLoopbackHost: '1' });
    assert.equal(
      resolveClientIp(new Request(`${testPublicSiteOrigin()}/mcp`)),
      '127.0.0.1',
    );
  });
});

describe('mcp-access/assert network', () => {
  /** 許可外 Host → 403 */
  it('returns 403 for disallowed host before calling core', async () => {
    setMcpEnv({ allowedHosts: 'allowed.example' });
    assert.equal(
      (
        await assertMcpAccess(foreignHostRequest(), {
          resourceKind: 'theme',
          fetch: mockCoreTokenValidation(200),
        })
      )?.status,
      403,
    );
  });

  /** Origin ありかつ許可外 → 403 */
  it('returns 403 when origin present and not allowed', async () => {
    setMcpEnv({
      allowedHosts: '127.0.0.1',
      allowedOrigins: 'https://allowed.example',
    });
    assert.equal(
      (
        await assertMcpAccess(
          allowedRequest({
            headers: { origin: 'https://evil.example' },
          }),
          {
            resourceKind: 'theme',
            fetch: mockCoreTokenValidation(200),
          },
        )
      )?.status,
      403,
    );
  });

  /** IP リストあり・不許可 → 403 */
  it('returns 403 when optional ip allowlist rejects', async () => {
    setMcpEnv({
      allowedHosts: '127.0.0.1',
      allowedIps: '203.0.113.0/24',
    });
    assert.equal(
      (
        await assertMcpAccess(
          allowedRequest({
            headers: { 'x-forwarded-for': '198.51.100.1' },
          }),
          {
            resourceKind: 'theme',
            fetch: mockCoreTokenValidation(200),
          },
        )
      )?.status,
      403,
    );
  });

  /** テーマとコンテンツは同じ公開サイト Host を使う */
  it('uses the same public site host for theme and content', async () => {
    setMcpEnv({ allowedHosts: testPublicSiteOrigin() });
    assert.equal(
      await assertMcpAccess(allowedRequest(), {
        resourceKind: 'content',
        fetch: mockCoreTokenValidation(
          200,
          ['mcp:content:read'],
          testMcpResource('content'),
        ),
      }),
      null,
    );
  });
});

describe('mcp-access/assert oauth', () => {
  /** 通過: Host + Core 検証 OK */
  it('returns null when host matches and core validation succeeds', async () => {
    setMcpEnv({ allowedHosts: '127.0.0.1' });
    assert.equal(
      await assertMcpAccess(allowedRequest(), {
        resourceKind: 'theme',
        fetch: mockCoreTokenValidation(200),
      }),
      null,
    );
  });

  /** Bearer 無し → 401 + WWW-Authenticate（SDK が resource_metadata を読める） */
  it('returns 401 with WWW-Authenticate when bearer missing', async () => {
    setMcpEnv({ allowedHosts: '127.0.0.1' });
    const response = await assertMcpAccess(
      new Request(testMcpResource('theme'), {
        headers: { host: testPublicSiteHost() },
      }),
      {
        resourceKind: 'theme',
        siteOrigin: testPublicSiteOrigin(),
        fetch: mockCoreTokenValidation(200),
      },
    );
    assert.ok(response instanceof Response);
    assert.equal(response.status, 401);
    assert.equal(
      response.headers.get('www-authenticate'),
      `Bearer resource_metadata="${testPublicSiteOrigin()}/.well-known/oauth-protected-resource/mcp/theme"`,
    );
    assert.equal(
      extractWWWAuthenticateParams(response).resourceMetadataUrl?.href,
      `${testPublicSiteOrigin()}/.well-known/oauth-protected-resource/mcp/theme`,
    );
  });

  describe('maps core validation HTTP status', () => {
    for (const [coreStatus, mcpStatus] of [
      [401, 401],
      [403, 403],
      [429, 503],
      [500, 503],
      [502, 503],
      [503, 503],
    ] as const) {
      /** 障害・429 を 401 にしない */
      it(`maps core ${coreStatus} to mcp ${mcpStatus}`, async () => {
        setMcpEnv({ allowedHosts: '127.0.0.1' });
        assert.equal(
          (
            await assertMcpAccess(allowedRequest(), {
              resourceKind: 'theme',
              fetch: mockCoreTokenValidation(coreStatus),
            })
          )?.status,
          mcpStatus,
        );
      });
    }
  });

  /** Core 不通 → 503 */
  it('returns 503 when core fetch throws', async () => {
    setMcpEnv({ allowedHosts: '127.0.0.1' });
    assert.equal(
      (
        await assertMcpAccess(allowedRequest(), {
          resourceKind: 'theme',
          fetch: (async () => {
            throw new Error('network');
          }) as typeof fetch,
        })
      )?.status,
      503,
    );
  });
});
