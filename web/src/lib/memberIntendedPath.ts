/**
 * 会員登録前の戻り先（同一サイト path）
 */
import { resolveSafeSameSitePath } from '@/lib/resolveSafeSameSitePath';

const GUEST_AUTH_PATHS = new Set([
  '/member/login',
  '/member/register',
  '/member/forgot-password',
  '/member/reset-password',
]);

/**
 * `?` / `#` より前のパス
 *
 * @param path 同一サイト href
 */
function pathnameOf(path: string): string {
  const offset = path.search(/[?#]/);

  return offset === -1 ? path : path.slice(0, offset);
}

/**
 * 登録・ログインへ渡す同一サイト戻り先。不適なら null
 *
 * @param raw クエリの redirect や現在地
 */
export function optionalSafeSameSitePath(
  raw: string | null | undefined,
): string | null {
  if (raw == null) {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed === '') {
    return null;
  }
  const resolved = resolveSafeSameSitePath(trimmed);
  if (resolved === '/' && trimmed !== '/') {
    return null;
  }
  if (GUEST_AUTH_PATHS.has(pathnameOf(resolved).replace(/\/$/, ''))) {
    return null;
  }

  return resolved;
}

/**
 * 会員ログイン／登録画面の href。戻り先があるときだけ redirect を付ける
 *
 * @param dest       ログインまたは登録
 * @param returnPath 登録前のページ
 */
export function memberGuestAuthHref(
  dest: '/member/login' | '/member/register',
  returnPath: string | null | undefined,
): string {
  const safe = optionalSafeSameSitePath(returnPath);
  if (safe === null) {
    return dest;
  }

  return `${dest}?redirect=${encodeURIComponent(safe)}`;
}
