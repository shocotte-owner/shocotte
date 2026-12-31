import { match } from 'ts-pattern';

/**
 * Protected resource metadata の URL 入力
 */
export interface McpOAuthMetadataOrigins {
  siteOrigin?: string;
  authorizationServer: string;
}

/**
 * RFC 9728 protected resource metadata
 */
interface ProtectedResourceMetadata {
  resource: string;
  authorizationServers: string[];
  scopesSupported: string[];
  bearerMethodsSupported: string[];
  resourceName: string;
}

/**
 * URL を末尾スラッシュなしのオリジンへ正規化する
 *
 * @param value URL
 */
function normalizeOrigin(value: string): string {
  return new URL(value).origin;
}

/**
 * Core が公開する認可サーバー issuer を取得する
 *
 * @param coreOrigin Next から接続する Core オリジン
 * @param fetcher HTTP fetch
 */
export async function loadAuthorizationServerIssuer(
  coreOrigin = process.env.CORE_ORIGIN ?? 'http://127.0.0.1:8000',
  fetcher: typeof fetch = fetch,
): Promise<string> {
  const response = await fetcher(
    `${normalizeOrigin(coreOrigin)}/.well-known/oauth-authorization-server`,
    { cache: 'no-store' },
  );
  if (!response.ok) {
    throw new Error('OAuth authorization server metadata is unavailable');
  }

  const metadata: unknown = await response.json();
  if (
    typeof metadata !== 'object' ||
    metadata === null ||
    !('issuer' in metadata) ||
    typeof metadata.issuer !== 'string'
  ) {
    throw new Error('OAuth authorization server metadata is invalid');
  }

  return new URL(metadata.issuer).toString().replace(/\/$/, '');
}

/**
 * MCP ごとの metadata を解決する
 *
 * @param resource MCP resource 名
 * @param origins URL 入力
 */
function resolveProtectedResourceMetadata(
  resource: string,
  origins: McpOAuthMetadataOrigins,
): ProtectedResourceMetadata | null {
  const siteOrigin = normalizeOrigin(
    origins.siteOrigin ??
      process.env.NEXT_PUBLIC_SITE_URL ??
      'http://127.0.0.1:3000',
  );
  const authorizationServer = new URL(origins.authorizationServer)
    .toString()
    .replace(/\/$/, '');

  return match(resource)
    .with('theme', () => ({
      resource: `${siteOrigin}/mcp/theme`,
      authorizationServers: [authorizationServer],
      scopesSupported: ['mcp:theme:read'],
      bearerMethodsSupported: ['header'],
      resourceName: 'Shocotte Theme MCP',
    }))
    .with('content', () => ({
      resource: `${siteOrigin}/mcp/content`,
      authorizationServers: [authorizationServer],
      scopesSupported: [
        'mcp:content:read',
        'mcp:content:write',
        'mcp:content:publish',
      ],
      bearerMethodsSupported: ['header'],
      resourceName: 'Shocotte Content MCP',
    }))
    .otherwise(() => null);
}

/**
 * RFC 9728 の JSON member 名へ変換する
 *
 * @param resource MCP resource 名
 * @param origins URL 入力
 */
export function buildProtectedResourceMetadata(
  resource: string,
  origins: McpOAuthMetadataOrigins,
): Record<string, unknown> | null {
  const metadata = resolveProtectedResourceMetadata(resource, origins);
  if (metadata === null) {
    return null;
  }

  return Object.fromEntries([
    ['resource', metadata.resource],
    ['authorization_servers', metadata.authorizationServers],
    ['scopes_supported', metadata.scopesSupported],
    ['bearer_methods_supported', metadata.bearerMethodsSupported],
    ['resource_name', metadata.resourceName],
  ]);
}
