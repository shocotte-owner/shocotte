/**
 * テーマ MCP テスト用の env 操作（口 ON/OFF + 共有ゲート）
 */

import {
  allowedRequest,
  foreignHostRequest,
  restoreMcpAccessEnv,
  setMcpEnv,
} from '../mcp-access/mcpAccessTestEnv';

const THEME_ENABLED_KEY = 'SHOCOTTE_THEME_MCP_ENABLED';
const originalThemeEnabled = process.env[THEME_ENABLED_KEY];

/** afterEach で元の env に戻す */
export function restoreThemeMcpEnv(): void {
  if (originalThemeEnabled === undefined) {
    delete process.env[THEME_ENABLED_KEY];
  } else {
    process.env[THEME_ENABLED_KEY] = originalThemeEnabled;
  }

  restoreMcpAccessEnv();
}

/**
 * テーマ口・共有ゲート用 env を上書きする
 *
 * @param values 設定値
 */
export function setThemeMcpEnv(values: {
  enabled?: string;
  allowedHosts?: string;
  allowedOrigins?: string;
  allowedIps?: string;
  trustLoopbackHost?: string;
}): void {
  if (values.enabled === undefined) {
    delete process.env[THEME_ENABLED_KEY];
  } else {
    process.env[THEME_ENABLED_KEY] = values.enabled;
  }

  setMcpEnv({
    allowedHosts: values.allowedHosts,
    allowedOrigins: values.allowedOrigins,
    allowedIps: values.allowedIps,
    trustLoopbackHost: values.trustLoopbackHost,
  });
}

export {
  mockCoreMcpRateConsume,
  mockCoreTokenValidation,
} from '../mcp-access/mcpAccessTestEnv';
export { foreignHostRequest, allowedRequest as themeRequest };
