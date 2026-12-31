/**
 * 管理ログイン後に戻してよい OAuth authorize パスだけを返す
 */

import { resolveSafeSameSitePath } from '@/lib/resolveSafeSameSitePath';

const FALLBACK = '/';

/**
 * `/oauth/authorize`（クエリ可）以外は落とす
 *
 * @param raw 管理ログインの redirect クエリ
 */
export function resolveSafeOAuthAuthorizeReturnPath(
  raw: string | null | undefined,
): string {
  const safe = resolveSafeSameSitePath(raw);
  let parsed: URL;
  try {
    parsed = new URL(safe, 'https://shocotte.invalid');
  } catch {
    return FALLBACK;
  }

  if (parsed.pathname !== '/oauth/authorize') {
    return FALLBACK;
  }

  return `${parsed.pathname}${parsed.search}`;
}
