/**
 * OAuth authorize 未ログイン時の短命・単回入口 ticket
 *
 * 管理プレフィックス外の `/oauth/session-entry/{ticket}` 用。
 * `SHOCOTTE_ADMIN_PATH` は経路に出さない
 */

import { resolveSafeOAuthAuthorizeReturnPath } from '@/lib/resolveSafeOAuthAuthorizeReturnPath';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/** ticket 有効秒数 */
export const OAUTH_SESSION_ENTRY_TTL_SECONDS = 600;

/** 入口パス接頭辞（管理プレフィックス外） */
export const OAUTH_SESSION_ENTRY_PATH_PREFIX = '/oauth/session-entry';

/** 入口 ticket が対象にする MCP */
export type OAuthSessionEntryResourceKind = 'theme' | 'content';

/**
 * ticket の中身
 */
export type OAuthSessionEntryPayload = {
  authorizePath: string;
  jti: string;
  exp: number;
  /** authorize の resource から決めた対象 MCP */
  resourceKind: OAuthSessionEntryResourceKind;
};

/**
 * authorize パスの resource から対象 MCP を決める
 *
 * @param authorizePath `/oauth/authorize` クエリ付き
 */
export function oauthSessionEntryResourceKind(
  authorizePath: string,
): OAuthSessionEntryResourceKind | null {
  const safe = resolveSafeOAuthAuthorizeReturnPath(authorizePath);
  if (safe === '/') {
    return null;
  }

  const resource = new URL(safe, 'https://shocotte.invalid').searchParams.get(
    'resource',
  );
  if (resource === null || resource.trim() === '') {
    return null;
  }

  try {
    const pathname = new URL(resource).pathname;
    if (pathname === '/mcp/theme') {
      return 'theme';
    }
    if (pathname === '/mcp/content') {
      return 'content';
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * ticket 署名用の秘密を読む
 *
 * @param secretOverride テスト用上書き
 * @param resourceKind 対象 MCP
 */
export function resolveOAuthSessionEntrySecret(
  secretOverride?: string,
  resourceKind?: OAuthSessionEntryResourceKind,
): string {
  const override = secretOverride?.trim() ?? '';
  if (override !== '') {
    return override;
  }

  if (resourceKind === undefined) {
    return '';
  }

  const envName =
    resourceKind === 'theme'
      ? 'SHOCOTTE_THEME_MCP_OAUTH_ENTRY_SECRET'
      : 'SHOCOTTE_CONTENT_MCP_OAUTH_ENTRY_SECRET';
  return process.env[envName]?.trim() ?? '';
}

/**
 * authorize パスを ticket 用に正規化する
 *
 * @param authorizePath `/oauth/authorize` またはクエリ付き
 */
function normalizeAuthorizePath(authorizePath: string): string | null {
  const safe = resolveSafeOAuthAuthorizeReturnPath(authorizePath);
  if (safe === '/') {
    return null;
  }

  return safe;
}

/**
 * HMAC 署名付き ticket を発行する
 *
 * @param authorizePath ログイン後に戻す authorize URL
 * @param options 秘密・現在時刻の上書き（テスト用）
 */
export function issueOAuthSessionEntryTicket(
  authorizePath: string,
  options?: { secret?: string; nowMs?: number },
): string | null {
  const normalized = normalizeAuthorizePath(authorizePath);
  if (normalized === null) {
    return null;
  }

  const nowMs = options?.nowMs ?? Date.now();
  const resourceKind = oauthSessionEntryResourceKind(normalized);
  if (resourceKind === null) {
    return null;
  }
  const secret = resolveOAuthSessionEntrySecret(options?.secret, resourceKind);
  if (secret === '') {
    return null;
  }
  const payload: OAuthSessionEntryPayload = {
    authorizePath: normalized,
    jti: randomBytes(16).toString('hex'),
    exp: Math.floor(nowMs / 1000) + OAUTH_SESSION_ENTRY_TTL_SECONDS,
    resourceKind,
  };
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url',
  );
  const sig = createHmac('sha256', secret).update(body).digest('base64url');

  return `${body}.${sig}`;
}

/**
 * HMAC が ticket 本文と一致するか
 *
 * @param body base64url 本文
 * @param sig 署名
 * @param secret HMAC 秘密
 */
function ticketSignatureMatches(
  body: string,
  sig: string,
  secret: string,
): boolean {
  const expected = createHmac('sha256', secret)
    .update(body)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (sigBuf.length !== expectedBuf.length) {
    return false;
  }

  return timingSafeEqual(sigBuf, expectedBuf);
}

/**
 * ticket 本文の形か
 *
 * @param parsed JSON
 */
function isTicketRecord(parsed: unknown): parsed is {
  authorizePath: string;
  jti: string;
  exp: number;
  resourceKind: OAuthSessionEntryResourceKind;
} {
  if (!isRecord(parsed) || !hasTicketFields(parsed)) {
    return false;
  }

  return isResourceKind(parsed.resourceKind);
}

/**
 * JSON オブジェクトか
 *
 * @param parsed JSON
 */
function isRecord(parsed: unknown): parsed is Record<string, unknown> {
  return typeof parsed === 'object' && parsed !== null;
}

/**
 * ticket の必須項目があるか
 *
 * @param parsed JSON オブジェクト
 */
function hasTicketFields(parsed: Record<string, unknown>): boolean {
  return (
    typeof parsed.authorizePath === 'string' &&
    typeof parsed.jti === 'string' &&
    parsed.jti.trim() !== '' &&
    typeof parsed.exp === 'number'
  );
}

/**
 * 対象 MCP か
 *
 * @param value resourceKind
 */
function isResourceKind(
  value: unknown,
): value is OAuthSessionEntryResourceKind {
  return value === 'theme' || value === 'content';
}

/**
 * ticket 本文を payload にする
 *
 * @param body base64url 本文
 */
function readTicketPayload(body: string): OAuthSessionEntryPayload | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return null;
  }

  if (!isTicketRecord(parsed)) {
    return null;
  }

  const authorizePath = normalizeAuthorizePath(parsed.authorizePath);
  if (authorizePath === null) {
    return null;
  }

  const resourceKind = oauthSessionEntryResourceKind(authorizePath);
  if (parsed.resourceKind !== resourceKind) {
    return null;
  }

  return {
    authorizePath,
    jti: parsed.jti,
    exp: parsed.exp,
    resourceKind: parsed.resourceKind,
  };
}

/**
 * `body.sig` に分ける
 *
 * @param ticket パス断片
 */
function splitTicket(ticket: string): [string, string] | null {
  const parts = ticket.split('.');
  const body = parts[0];
  const sig = parts[1];
  if (parts.length !== 2 || body === undefined || sig === undefined) {
    return null;
  }
  if (body === '' || sig === '') {
    return null;
  }

  return [body, sig];
}

/**
 * ticket を検証する（署名・期限・authorize パス）
 *
 * @param ticket パス断片
 * @param options 秘密・現在時刻の上書き（テスト用）
 */
export function verifyOAuthSessionEntryTicket(
  ticket: string,
  options?: { secret?: string; nowMs?: number },
): OAuthSessionEntryPayload | null {
  const pair = splitTicket(ticket);
  if (pair === null) {
    return null;
  }

  const [body, sig] = pair;
  const claimed = readTicketPayload(body);
  if (claimed === null) {
    return null;
  }
  const secret = resolveOAuthSessionEntrySecret(
    options?.secret,
    claimed.resourceKind,
  );
  if (secret === '') {
    return null;
  }
  if (!ticketSignatureMatches(body, sig, secret)) {
    return null;
  }

  const payload = readTicketPayload(body);
  const nowSec = Math.floor((options?.nowMs ?? Date.now()) / 1000);
  if (payload === null || payload.exp <= nowSec) {
    return null;
  }

  return payload;
}

/**
 * 入口 URL を組み立てる
 *
 * @param ticket 発行済み ticket
 */
export function oauthSessionEntryHref(ticket: string): string {
  return `${OAUTH_SESSION_ENTRY_PATH_PREFIX}/${encodeURIComponent(ticket)}`;
}

/**
 * 消費済み cookie 名
 *
 * @param jti ticket 識別子
 */
export function oauthSessionEntryUsedCookieName(jti: string): string {
  return `shocotte_oauth_entry_used_${jti}`;
}
