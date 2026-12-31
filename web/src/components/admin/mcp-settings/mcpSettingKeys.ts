/** コンテンツ MCP 公開許可の設定 key（Wire camel） */
export const CONTENT_MCP_ALLOW_PUBLISH_KEY = 'contentMcpAllowPublish';

/** MCP 設定画面が保存するキー */
export const MCP_SETTING_SAVE_KEYS = new Set([CONTENT_MCP_ALLOW_PUBLISH_KEY]);

/**
 * Cursor 用 public client id（秘密ではない。製品 seeder 既定）
 */
export const MCP_PUBLIC_CLIENT_ID = '01996ab8-8e2f-7e30-9c48-6f67f0b603c1';

/**
 * Claude Code 用 public client id（秘密ではない。製品 seeder 既定）
 */
export const MCP_CLAUDE_CODE_CLIENT_ID = '1cfd97c7-0dab-41b0-a8f3-7519a1e1257f';

/**
 * Codex 用 public client id（秘密ではない。製品 seeder 既定）
 */
export const MCP_CODEX_CLIENT_ID = 'cad52ec0-8098-456a-a6dd-cba75a5a22fc';

/**
 * VS Code 用 public client id（秘密ではない。製品 seeder 既定）
 */
export const MCP_VS_CODE_CLIENT_ID = '862d6048-0bee-4c92-a56e-bf177b07225b';

/** OAuth コールバックで製品に登録済みのポート */
export const MCP_OAUTH_CALLBACK_PORT = 8787;

/**
 * 末尾スラッシュを除いた origin
 *
 * @param origin サイト origin
 */
function siteOrigin(origin: string): string {
  return origin.replace(/\/$/, '');
}

/** ホスト名を取得できないときの接続名の接頭辞 */
const MCP_SERVER_NAME_FALLBACK_PREFIX = 'shocotte';

/**
 * MCP 接続名（AI クライアント側の登録名）
 * - 同じクライアントに複数サイトを登録しても衝突しないよう、サイトのホスト名から作る
 * - 例: https://cms.example.com → cms-example-com-theme / cms-example-com-content
 *
 * @param origin サイト origin
 */
export function mcpServerNames(origin: string): {
  theme: string;
  content: string;
} {
  let host = '';
  try {
    host = new URL(origin).hostname;
  } catch {
    host = '';
  }
  const slug = host
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const prefix = slug === '' ? MCP_SERVER_NAME_FALLBACK_PREFIX : slug;

  return { theme: `${prefix}-theme`, content: `${prefix}-content` };
}

/**
 * Cursor 向け mcp.json 例
 *
 * @param origin サイト origin
 */
export function buildCursorMcpJsonExample(origin: string): string {
  const base = siteOrigin(origin);
  const names = mcpServerNames(base);
  return JSON.stringify(
    {
      mcpServers: {
        [names.content]: {
          url: `${base}/mcp/content`,
          auth: {
            CLIENT_ID: MCP_PUBLIC_CLIENT_ID,
          },
        },
        [names.theme]: {
          url: `${base}/mcp/theme`,
          auth: {
            CLIENT_ID: MCP_PUBLIC_CLIENT_ID,
          },
        },
      },
    },
    null,
    2,
  );
}

/**
 * Claude Code 向け CLI 登録・ログイン例
 *
 * @param origin サイト origin
 */
export function buildClaudeCodeMcpCommandExample(origin: string): string {
  const base = siteOrigin(origin);
  const client = `--client-id ${MCP_CLAUDE_CODE_CLIENT_ID}`;
  const callback = `--callback-port ${MCP_OAUTH_CALLBACK_PORT}`;
  const names = mcpServerNames(base);

  return [
    `claude mcp add --transport http ${client} ${callback} ${names.theme} ${base}/mcp/theme`,
    `claude mcp add --transport http ${client} ${callback} ${names.content} ${base}/mcp/content`,
    `claude mcp login ${names.theme}`,
    `claude mcp login ${names.content}`,
  ].join('\n');
}

/**
 * Codex 向け CLI 登録・ログイン例
 *
 * @param origin サイト origin
 */
export function buildCodexMcpCommandExample(origin: string): string {
  const base = siteOrigin(origin);
  const names = mcpServerNames(base);

  return [
    `codex mcp add ${names.theme} --url ${base}/mcp/theme --oauth-client-id ${MCP_CODEX_CLIENT_ID}`,
    `codex mcp add ${names.content} --url ${base}/mcp/content --oauth-client-id ${MCP_CODEX_CLIENT_ID}`,
    `codex mcp login ${names.theme}`,
    `codex mcp login ${names.content}`,
  ].join('\n');
}

/**
 * VS Code / Copilot 向け `.vscode/mcp.json` 例
 *
 * @param origin サイト origin
 */
export function buildVsCodeMcpJsonExample(origin: string): string {
  const base = siteOrigin(origin);
  const names = mcpServerNames(base);
  return JSON.stringify(
    {
      servers: {
        [names.content]: {
          type: 'http',
          url: `${base}/mcp/content`,
          oauth: {
            clientId: MCP_VS_CODE_CLIENT_ID,
          },
        },
        [names.theme]: {
          type: 'http',
          url: `${base}/mcp/theme`,
          oauth: {
            clientId: MCP_VS_CODE_CLIENT_ID,
          },
        },
      },
    },
    null,
    2,
  );
}
