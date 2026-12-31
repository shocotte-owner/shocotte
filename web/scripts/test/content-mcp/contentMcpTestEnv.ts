/**
 * コンテンツ MCP テスト用の env 操作（口 ON/OFF + 共有ゲート）
 */

import {
  allowedRequest,
  foreignHostRequest,
  mockCoreMcpRateConsume,
  mockCoreTokenValidation,
  restoreMcpAccessEnv,
  setMcpEnv,
  testMcpResource,
} from '../mcp-access/mcpAccessTestEnv';

const CONTENT_ENABLED_KEY = 'SHOCOTTE_CONTENT_MCP_ENABLED';
const originalContentEnabled = process.env[CONTENT_ENABLED_KEY];

/** afterEach で元の env に戻す */
export function restoreContentMcpEnv(): void {
  if (originalContentEnabled === undefined) {
    delete process.env[CONTENT_ENABLED_KEY];
  } else {
    process.env[CONTENT_ENABLED_KEY] = originalContentEnabled;
  }

  restoreMcpAccessEnv();
}

/**
 * コンテンツ口・共有ゲート用 env を上書きする
 *
 * @param values 設定値
 */
export function setContentMcpEnv(values: {
  enabled?: string;
  allowedHosts?: string;
  allowedOrigins?: string;
  allowedIps?: string;
  trustLoopbackHost?: string;
}): void {
  if (values.enabled === undefined) {
    delete process.env[CONTENT_ENABLED_KEY];
  } else {
    process.env[CONTENT_ENABLED_KEY] = values.enabled;
  }

  setMcpEnv({
    allowedHosts: values.allowedHosts,
    allowedOrigins: values.allowedOrigins,
    allowedIps: values.allowedIps,
    trustLoopbackHost: values.trustLoopbackHost,
  });
}

/**
 * 許可 Host / OAuth Bearer 付きのコンテンツ口通過用リクエストを作る
 *
 * @param overrides 追加ヘッダー・URL
 */
export function contentRequest(overrides?: {
  url?: string;
  headers?: Record<string, string>;
}): Request {
  return allowedRequest({
    url: testMcpResource('content'),
    ...overrides,
  });
}

/** 許可外 Host のコンテンツ口リクエスト */
export function foreignHostContentRequest(overrides?: {
  url?: string;
  headers?: Record<string, string>;
}): Request {
  return foreignHostRequest({
    url: 'http://evil.example/mcp/content',
    ...overrides,
  });
}

export { mockCoreMcpRateConsume, mockCoreTokenValidation };
