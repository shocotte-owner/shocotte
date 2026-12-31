/**
 * MCP 口共通のアクセス制御（口非依存）
 *
 * Host・Origin・任意 IP のあと、OAuth access token を Core で毎回検証する
 * 口ごとの ON/OFF は呼び出し側で先に判定する
 *
 * 環境変数（web コンテナ／ルート `.env`）。テーマとコンテンツで別々に持つ:
 * - `SHOCOTTE_THEME_MCP_ALLOWED_ORIGINS` / `SHOCOTTE_CONTENT_MCP_ALLOWED_ORIGINS`
 * - `SHOCOTTE_THEME_MCP_ALLOWED_IPS` / `SHOCOTTE_CONTENT_MCP_ALLOWED_IPS`
 * - `SHOCOTTE_MCP_TRUST_LOOPBACK_HOST` … `1` のときループバック Host を 127.0.0.1 とみなす
 * - `CORE_ORIGIN` … Core の検証 API（未設定時は http://127.0.0.1:8000）
 * - `NEXT_PUBLIC_SITE_URL` / `SHOCOTTE_FRONT_URL` … 公開サイト URL。MCP の許可 Host と canonical resource に使う（`APP_URL` ではない）
 */

import { match } from 'ts-pattern';
import { isIpAllowed, resolveClientIp } from './ip';
import { readValidationIdentity } from './validationIdentity';

export { isIpAllowed, resolveClientIp } from './ip';

/** MCP resource 種別 */
export type McpResourceKind = 'theme' | 'content';

/** assertMcpAccess のオプション */
export type AssertMcpAccessOptions = {
  resourceKind: McpResourceKind;
  siteOrigin?: string;
  coreOrigin?: string;
  fetch?: typeof fetch;
};

/** Core 検証に通った OAuth access（token は Tool→Core 用、ログに出さない） */
export type McpOAuthAccess = {
  accessToken: string;
  scopes: string[];
  userId: string;
  clientId: string;
  /** grant が無いときは null */
  grantId: string | null;
  resource: string;
};

/** カンマ区切り env をトリム済み配列にする */
export function parseCommaSeparatedEnv(raw: string | undefined): string[] {
  const trimmed = raw?.trim() ?? '';
  if (trimmed === '') {
    return [];
  }

  return trimmed
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry !== '');
}

/** Host / Origin / IP の設定名 */
type McpAllowListName = 'ALLOWED_ORIGINS' | 'ALLOWED_IPS';

/**
 * 対象 MCP の許可リストを読む
 *
 * @param resourceKind theme / content
 * @param name 許可リスト名
 */
function readMcpAllowList(
  resourceKind: McpResourceKind,
  name: McpAllowListName,
): string {
  const prefix = match(resourceKind)
    .with('theme', () => 'SHOCOTTE_THEME_MCP_')
    .with('content', () => 'SHOCOTTE_CONTENT_MCP_')
    .exhaustive();
  return process.env[`${prefix}${name}`]?.trim() ?? '';
}

/**
 * 公開サイトのオリジン（許可 Host と OAuth resource の正）
 *
 * `APP_URL`（Core）は見ない
 */
export function resolvePublicSiteOrigin(): string {
  const fromWebPort = process.env.WEB_PORT?.trim();
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.SHOCOTTE_FRONT_URL?.trim() ||
    (fromWebPort !== undefined && fromWebPort !== ''
      ? `http://127.0.0.1:${fromWebPort}`
      : 'http://127.0.0.1:3000');

  return normalizeOrigin(raw);
}

/**
 * Core 原点（検証 API）。CORE_ORIGIN → CORE_PORT → 既定 8000
 */
export function resolveCoreOrigin(): string {
  const fromEnv = process.env.CORE_ORIGIN?.trim();
  if (fromEnv !== undefined && fromEnv !== '') {
    return normalizeOrigin(fromEnv);
  }

  const fromCorePort = process.env.CORE_PORT?.trim();
  if (fromCorePort !== undefined && fromCorePort !== '') {
    return normalizeOrigin(`http://127.0.0.1:${fromCorePort}`);
  }

  return 'http://127.0.0.1:8000';
}

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

/**
 * 公開サイト URL から許可 Host を決める
 *
 * ループバックなら 127.0.0.1 と localhost（と [::1]）を両方許す
 */
export function parseMcpAllowedHosts(): string[] {
  try {
    const host = normalizeHost(new URL(resolvePublicSiteOrigin()).host);
    if (LOOPBACK_HOSTS.has(host)) {
      return ['127.0.0.1', 'localhost', '[::1]'];
    }

    return [host];
  } catch {
    return [];
  }
}

/**
 * 許可 Origin 一覧（完全一致用）
 *
 * @param resourceKind theme / content
 */
export function parseMcpAllowedOrigins(
  resourceKind: McpResourceKind,
): string[] {
  return parseCommaSeparatedEnv(
    readMcpAllowList(resourceKind, 'ALLOWED_ORIGINS'),
  );
}

/**
 * 任意の IP 許可一覧（空なら IP チェック無し）
 *
 * @param resourceKind theme / content
 */
export function parseMcpAllowedIps(resourceKind: McpResourceKind): string[] {
  return parseCommaSeparatedEnv(readMcpAllowList(resourceKind, 'ALLOWED_IPS'));
}

/**
 * リクエスト Host が許可リストに含まれるか
 *
 * @param request 受信リクエスト
 * @param allowedHosts 許可ホスト（normalize 済み想定）
 */
export function isHostAllowed(
  request: Request,
  allowedHosts: string[],
): boolean {
  if (allowedHosts.length === 0) {
    return false;
  }

  const requestHost = resolveRequestHost(request);
  if (requestHost === null) {
    return false;
  }

  return allowedHosts.includes(requestHost);
}

/**
 * Origin ヘッダーがあるときだけ許可一覧と照合する
 *
 * Origin 無し（Cursor 等）は true、一覧が空で Origin ありは false
 *
 * @param request 受信リクエスト
 * @param allowedOrigins 許可 Origin（完全一致）
 */
export function isOriginAllowed(
  request: Request,
  allowedOrigins: string[],
): boolean {
  const origin = request.headers.get('origin')?.trim() ?? '';
  if (origin === '') {
    return true;
  }

  if (allowedOrigins.length === 0) {
    return false;
  }

  return allowedOrigins.includes(origin);
}

/**
 * Authorization から Bearer トークンを取り出す
 *
 * @param request 受信リクエスト
 */
export function extractBearerToken(request: Request): string | null {
  const header = request.headers.get('authorization')?.trim() ?? '';
  const matchResult = /^Bearer\s+(\S+)$/i.exec(header);
  if (matchResult === null) {
    return null;
  }

  const token = matchResult[1]?.trim() ?? '';
  return token === '' ? null : token;
}

/**
 * protected resource metadata URL（RFC 9728）
 *
 * @param resourceKind theme / content
 * @param siteOrigin サイトオリジン
 */
export function protectedResourceMetadataUrl(
  resourceKind: McpResourceKind,
  siteOrigin: string,
): string {
  const origin = normalizeOrigin(siteOrigin);
  return match(resourceKind)
    .with(
      'theme',
      () => `${origin}/.well-known/oauth-protected-resource/mcp/theme`,
    )
    .with(
      'content',
      () => `${origin}/.well-known/oauth-protected-resource/mcp/content`,
    )
    .exhaustive();
}

/**
 * canonical resource URL
 *
 * @param resourceKind theme / content
 * @param siteOrigin サイトオリジン
 */
export function canonicalMcpResource(
  resourceKind: McpResourceKind,
  siteOrigin: string,
): string {
  const origin = normalizeOrigin(siteOrigin);
  return match(resourceKind)
    .with('theme', () => `${origin}/mcp/theme`)
    .with('content', () => `${origin}/mcp/content`)
    .exhaustive();
}

/**
 * MCP 共通ゲートを検証する
 *
 * 順: Host → Origin（あれば）→ 任意 IP → OAuth（Core 毎回検証）
 * 通過時は null、拒否時は短文の Response（401 / 403 / 503）
 *
 * @param request 受信リクエスト
 * @param options resource 種別と検証先
 */
export async function assertMcpAccess(
  request: Request,
  options: AssertMcpAccessOptions,
): Promise<Response | null> {
  const resolved = await resolveMcpOAuthAccess(request, options);
  return resolved instanceof Response ? resolved : null;
}

/**
 * MCP 共通ゲートを検証し、通過時は access token と scopes を返す
 *
 * @param request 受信リクエスト
 * @param options resource 種別と検証先
 */
export async function resolveMcpOAuthAccess(
  request: Request,
  options: AssertMcpAccessOptions,
): Promise<McpOAuthAccess | Response> {
  const networkDenied = assertMcpNetworkGate(request, options.resourceKind);
  if (networkDenied !== null) {
    return networkDenied;
  }

  return resolveMcpOAuthToken(request, options);
}

/**
 * Host／Origin／任意 IP だけを検証する
 *
 * @param request 受信リクエスト
 * @param resourceKind theme / content
 */
function assertMcpNetworkGate(
  request: Request,
  resourceKind: McpResourceKind,
): Response | null {
  const allowedHosts = parseMcpAllowedHosts();
  if (!isHostAllowed(request, allowedHosts)) {
    return forbiddenResponse();
  }

  const allowedOrigins = parseMcpAllowedOrigins(resourceKind);
  if (!isOriginAllowed(request, allowedOrigins)) {
    return forbiddenResponse();
  }

  const allowedIps = parseMcpAllowedIps(resourceKind);
  if (allowedIps.length === 0) {
    return null;
  }

  const clientIp = resolveClientIp(request);
  if (clientIp === null || !isIpAllowed(clientIp, allowedIps)) {
    return forbiddenResponse();
  }

  return null;
}

/**
 * OAuth access token を Core で検証し、通過時は scopes 付きで返す
 *
 * @param request 受信リクエスト
 * @param options resource 種別と検証先
 */
async function resolveMcpOAuthToken(
  request: Request,
  options: AssertMcpAccessOptions,
): Promise<McpOAuthAccess | Response> {
  const siteOrigin = options.siteOrigin ?? resolvePublicSiteOrigin();
  const coreOrigin = options.coreOrigin ?? resolveCoreOrigin();
  const metadataUrl = protectedResourceMetadataUrl(
    options.resourceKind,
    siteOrigin,
  );
  const accessToken = extractBearerToken(request);
  if (accessToken === null) {
    return unauthorizedResponse(metadataUrl);
  }

  return validateAccessTokenWithCore({
    accessToken,
    resource: canonicalMcpResource(options.resourceKind, siteOrigin),
    metadataUrl,
    coreOrigin,
    fetch: options.fetch ?? fetch,
  });
}

/**
 * Core resource-token validate を呼ぶ
 *
 * 200 以外は status を写す: token 不正 401、権限不足 403、それ以外（429・5xx 等）は検証不能 503
 *
 * @param input 検証入力
 */
async function validateAccessTokenWithCore(input: {
  accessToken: string;
  resource: string;
  metadataUrl: string;
  coreOrigin: string;
  fetch: typeof fetch;
}): Promise<McpOAuthAccess | Response> {
  let validation: Response;
  try {
    validation = await input.fetch(
      `${normalizeOrigin(input.coreOrigin)}/oauth/resource-token/validate`,
      {
        method: 'POST',
        headers: {
          authorization: `Bearer ${input.accessToken}`,
          accept: 'application/json',
          'content-type': 'application/json',
        },
        body: JSON.stringify({ resource: input.resource }),
        cache: 'no-store',
      },
    );
  } catch {
    return serviceUnavailableResponse();
  }

  if (!validation.ok) {
    return match(validation.status)
      .with(401, () => unauthorizedResponse(input.metadataUrl))
      .with(403, () => forbiddenResponse())
      .otherwise(() => serviceUnavailableResponse());
  }

  const identity = await readValidationIdentity(validation);
  if (identity === null) {
    return serviceUnavailableResponse();
  }

  return {
    accessToken: input.accessToken,
    scopes: identity.scopes,
    userId: identity.userId,
    clientId: identity.clientId,
    grantId: identity.grantId,
    resource: identity.resource,
  };
}

/**
 * リクエストの Host（ポート無し・小文字）を解決する
 *
 * @param request 受信リクエスト
 */
function resolveRequestHost(request: Request): string | null {
  const hostHeader = request.headers.get('host')?.trim() ?? '';
  if (hostHeader !== '') {
    return normalizeHost(hostHeader);
  }

  try {
    return normalizeHost(new URL(request.url).host);
  } catch {
    return null;
  }
}

/**
 * Host をポート無し・小文字に揃える
 *
 * @param host Host または hostname:port
 */
function normalizeHost(host: string): string {
  const trimmed = host.trim().toLowerCase();
  if (trimmed.startsWith('[')) {
    const end = trimmed.indexOf(']');
    if (end !== -1) {
      return trimmed.slice(0, end + 1);
    }
  }

  const colon = trimmed.lastIndexOf(':');
  if (colon !== -1 && /^\d+$/.test(trimmed.slice(colon + 1))) {
    return trimmed.slice(0, colon);
  }

  return trimmed;
}

/**
 * URL をオリジン（末尾スラッシュ無し）にする
 *
 * @param value URL
 */
function normalizeOrigin(value: string): string {
  return new URL(value).origin;
}

/** 403 Forbidden（短文） */
function forbiddenResponse(): Response {
  return new Response('Forbidden', { status: 403 });
}

/** 503（Core 検証不能） */
function serviceUnavailableResponse(): Response {
  return new Response('Service Unavailable', { status: 503 });
}

/**
 * 401 Unauthorized + WWW-Authenticate（RFC 9728）
 *
 * @param metadataUrl protected resource metadata URL
 */
function unauthorizedResponse(metadataUrl: string): Response {
  return new Response('Unauthorized', {
    status: 401,
    headers: {
      'WWW-Authenticate': `Bearer resource_metadata="${metadataUrl}"`,
    },
  });
}
