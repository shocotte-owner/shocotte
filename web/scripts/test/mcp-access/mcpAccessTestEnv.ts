/**
 * mcp-access テスト用の env 操作
 */

import { resolvePublicSiteOrigin } from '../../mcp-access/access';

/** 公開サイト origin（NEXT_PUBLIC_SITE_URL / SHOCOTTE_FRONT_URL / WEB_PORT） */
export function testPublicSiteOrigin(): string {
  return resolvePublicSiteOrigin();
}

/** 公開サイト Host（Request の host ヘッダ用） */
export function testPublicSiteHost(): string {
  return new URL(testPublicSiteOrigin()).host;
}

/** MCP resource URL */
export function testMcpResource(kind: 'theme' | 'content'): string {
  return `${testPublicSiteOrigin()}/mcp/${kind}`;
}

export const MCP_ACCESS_ENV_KEYS = [
  'SHOCOTTE_THEME_MCP_ALLOWED_ORIGINS',
  'SHOCOTTE_THEME_MCP_ALLOWED_IPS',
  'SHOCOTTE_CONTENT_MCP_ALLOWED_ORIGINS',
  'SHOCOTTE_CONTENT_MCP_ALLOWED_IPS',
  'SHOCOTTE_MCP_TRUST_LOOPBACK_HOST',
  'NEXT_PUBLIC_SITE_URL',
  'SHOCOTTE_FRONT_URL',
  'CORE_ORIGIN',
] as const;

const originalEnv = new Map<string, string | undefined>();

for (const key of MCP_ACCESS_ENV_KEYS) {
  originalEnv.set(key, process.env[key]);
}

/** afterEach で元の env に戻す */
export function restoreMcpAccessEnv(): void {
  for (const key of MCP_ACCESS_ENV_KEYS) {
    const value = originalEnv.get(key);
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
}

/** MCP 入口の許可リスト */
type McpAllowEnv = {
  allowedHosts?: string;
  allowedOrigins?: string;
  allowedIps?: string;
};

/**
 * テスト用の Host 指定を公開サイト URL にする
 *
 * @param allowedHosts ホストまたは URL（カンマの先頭だけ使う）
 */
function siteUrlFromAllowedHosts(allowedHosts: string): string {
  const first = allowedHosts.split(',')[0]?.trim() ?? '';
  if (first === '') {
    return '';
  }

  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(first)) {
    return first;
  }

  return `http://${first}`;
}

/**
 * 環境変数を空なら削除、値があれば上書きする
 *
 * @param key 変数名
 * @param value 未指定なら削除
 */
function assignEnv(key: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[key];
    return;
  }

  process.env[key] = value;
}

/**
 * 両 MCP に同じテスト値を設定する
 *
 * @param values 設定値
 */
export function setMcpEnv(
  values: McpAllowEnv & {
    trustLoopbackHost?: string;
  },
): void {
  setMcpResourceEnv('theme', values);
  setMcpResourceEnv('content', values);
  assignEnv('SHOCOTTE_MCP_TRUST_LOOPBACK_HOST', values.trustLoopbackHost);
  if (values.allowedHosts !== undefined) {
    assignEnv(
      'NEXT_PUBLIC_SITE_URL',
      siteUrlFromAllowedHosts(values.allowedHosts),
    );
  }
}

/**
 * 指定 MCP の許可リストを上書きする
 *
 * @param resourceKind theme / content
 * @param values 設定値
 */
export function setMcpResourceEnv(
  resourceKind: 'theme' | 'content',
  values: McpAllowEnv,
): void {
  const prefix =
    resourceKind === 'theme' ? 'SHOCOTTE_THEME_MCP_' : 'SHOCOTTE_CONTENT_MCP_';
  assignEnv(`${prefix}ALLOWED_ORIGINS`, values.allowedOrigins);
  assignEnv(`${prefix}ALLOWED_IPS`, values.allowedIps);
  if (values.allowedHosts !== undefined) {
    assignEnv(
      'NEXT_PUBLIC_SITE_URL',
      siteUrlFromAllowedHosts(values.allowedHosts),
    );
  }
}

/**
 * Core resource-token validate（と mcp-rate/consume）をモックする
 *
 * validate は status／scopes／resource、consume は常に 204（枠内）
 *
 * @param status 検証応答ステータス
 * @param scopes 成功時に返す scopes
 * @param resource 成功時に返す canonical resource
 */
export function mockCoreTokenValidation(
  status = 200,
  scopes: string[] = ['mcp:theme:read'],
  resource: string = testMcpResource('theme'),
): typeof fetch {
  return (async (input: RequestInfo | URL) => {
    const url =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.href
          : input.url;

    if (url.includes('/oauth/mcp-rate/consume')) {
      return new Response(null, { status: 204 });
    }

    if (url.includes('/oauth/mcp-audit')) {
      return new Response(null, { status: 204 });
    }

    return new Response(
      status === 200
        ? JSON.stringify({
            active: true,
            resource,
            scopes,
            userId: '1',
            clientId: 'cursor-client-test',
            grantId: 'grant-test-1',
          })
        : JSON.stringify({ error: 'invalid_token' }),
      {
        status,
        headers: { 'content-type': 'application/json' },
      },
    );
  }) as typeof fetch;
}

/**
 * Core mcp-rate/consume だけを固定ステータスで返す（validate は 200）
 *
 * @param status 消費応答（204／429 等）
 */
export function mockCoreMcpRateConsume(status: number): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.href
          : input.url;

    if (url.includes('/oauth/mcp-rate/consume')) {
      if (status === 204) {
        return new Response(null, { status: 204 });
      }

      return new Response(
        JSON.stringify({
          error: status === 429 ? 'rate_limited' : 'invalid_token',
        }),
        {
          status,
          headers: { 'content-type': 'application/json' },
        },
      );
    }

    return mockCoreTokenValidation(200)(input, init);
  }) as typeof fetch;
}

/**
 * 許可 Host / OAuth Bearer 付きの通過用リクエストを作る
 *
 * @param overrides 追加ヘッダー・URL
 */
export function allowedRequest(overrides?: {
  url?: string;
  headers?: Record<string, string>;
}): Request {
  return new Request(overrides?.url ?? testMcpResource('theme'), {
    headers: {
      host: testPublicSiteHost(),
      authorization: 'Bearer oauth-access-token',
      ...overrides?.headers,
    },
  });
}

/**
 * 許可 Host と一致しない Request（Host 拒否のテスト用）
 *
 * setMcpEnv の allowedHosts が公開サイト URL を上書きしたあとも、
 * わざと別 Host で送る
 */
export function foreignHostRequest(overrides?: {
  url?: string;
  headers?: Record<string, string>;
}): Request {
  return new Request(overrides?.url ?? 'http://evil.example/mcp/theme', {
    headers: {
      host: 'evil.example',
      authorization: 'Bearer oauth-access-token',
      ...overrides?.headers,
    },
  });
}
