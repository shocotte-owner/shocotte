/**
 * SHOCOTTE_ADMIN_PATH の解決（Core AdminBasePath と同じ規則）
 */

/** Core `AdminBasePath::DEFAULT_PATH` と同じ */
export const DEFAULT_SHOCOTTE_ADMIN_PATH = 'admin';

/**
 * 管理プレフィックスに使えないセグメント（Core `AdminBasePath::reservedPaths` と同じ）
 */
const RESERVED_ADMIN_PATHS: ReadonlySet<string> = new Set([
  '_next',
  'api',
  'sanctum',
  'storage',
  'mcp',
  'resolve',
  'articles',
  'forms',
  'member',
]);

const ADMIN_PATH_MAX_LENGTH = 64;
const ADMIN_PATH_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * スラッグ形式（小文字英数字とハイフン、1〜64 文字）かどうか
 *
 * @param value 検証対象（すでに trim・小文字化済み）
 */
function isValidAdminPathSlug(value: string): boolean {
  if (value.length < 1 || value.length > ADMIN_PATH_MAX_LENGTH) {
    return false;
  }

  return ADMIN_PATH_SLUG.test(value);
}

/**
 * 管理画面 URL の第1セグメントを解決する
 *
 * 空・不正スラッグ・予約語は `admin`。大文字は小文字にする
 *
 * @param raw env 値または API の path
 */
export function resolveShocotteAdminPath(raw: unknown): string {
  if (typeof raw !== 'string') {
    return DEFAULT_SHOCOTTE_ADMIN_PATH;
  }
  const normalized = raw.trim().toLowerCase();
  if (
    !isValidAdminPathSlug(normalized) ||
    RESERVED_ADMIN_PATHS.has(normalized)
  ) {
    return DEFAULT_SHOCOTTE_ADMIN_PATH;
  }

  return normalized;
}
