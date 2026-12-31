import {
  DEFAULT_SHOCOTTE_ADMIN_PATH,
  resolveShocotteAdminPath,
} from './resolveShocotteAdminPath';

/** 管理画面 URL 第1セグメントの既定値 */
export const DEFAULT_ADMIN_BASE_PATH = DEFAULT_SHOCOTTE_ADMIN_PATH;

let cachedBasePath: string | null = null;

/**
 * キャッシュ済みベースパス（未設定なら null）
 */
export function getAdminBasePathCache(): string | null {
  return cachedBasePath;
}

/**
 * テストや Provider 用にキャッシュを差し替える
 *
 * @param path ベースパス。null でクリア
 */
export function setAdminBasePathCache(path: string | null): void {
  cachedBasePath = path;
}

/**
 * Core の base-path API を叩く
 */
async function requestAdminBasePath(): Promise<string> {
  const url =
    typeof window === 'undefined'
      ? `${process.env.CORE_ORIGIN ?? 'http://127.0.0.1:8000'}/api/admin/base-path`
      : '/api/admin/base-path';
  const res = await fetch(url, {
    headers: { accept: 'application/json' },
    cache: 'no-store',
    ...(typeof window !== 'undefined'
      ? { credentials: 'include' as const }
      : {}),
  });
  if (!res.ok) {
    return DEFAULT_ADMIN_BASE_PATH;
  }
  const data = (await res.json()) as { path?: string };
  return resolveShocotteAdminPath(data.path);
}

/**
 * Core から管理ベースパスを取得する
 *
 * 公開 API のため Cookie 不要。サーバは CORE_ORIGIN、ブラウザは同一オリジン /api
 * （next/headers に依存しない — Client バンドルに乗せられる）
 */
export async function fetchAdminBasePath(): Promise<string> {
  // ブラウザのみキャッシュ（サーバは env 変更後も毎回 Core を読む）
  if (typeof window !== 'undefined' && cachedBasePath) {
    return cachedBasePath;
  }

  try {
    const resolved = await requestAdminBasePath();
    if (typeof window !== 'undefined') {
      cachedBasePath = resolved;
    }
    return resolved;
  } catch {
    return DEFAULT_ADMIN_BASE_PATH;
  }
}

/**
 * パス先頭の `/admin` を現在のベースに差し替える
 *
 * 引数は従来どおり `/admin/dashboard` でも、相対 `/dashboard` でも可。
 * `/api/admin` は対象外（この関数に渡さないこと）
 *
 * @param path 管理画面内パス
 * @param base 既知のベースパス（省略時はキャッシュ、なければ admin）
 */
export function adminHref(path: string, base?: string): string {
  const b = resolveShocotteAdminPath(base ?? cachedBasePath);
  let rest = path.trim();
  if (rest.startsWith('/admin/') || rest === '/admin') {
    rest = rest === '/admin' ? '' : rest.slice('/admin'.length);
  }
  if (!rest.startsWith('/')) {
    rest = rest === '' ? '' : `/${rest}`;
  }
  return rest === '' || rest === '/' ? `/${b}` : `/${b}${rest}`;
}

/**
 * pathname が管理画面配下か（第1セグメントが base）
 *
 * @param pathname URL pathname
 * @param base 管理ベースパス
 */
export function isAdminPathname(pathname: string, base: string): boolean {
  const b = resolveShocotteAdminPath(base);
  return pathname === `/${b}` || pathname.startsWith(`/${b}/`);
}

/**
 * 管理 API の 401 時に飛ばすログイン URL。公開・会員 path では null
 *
 * 現在 path の第1セグメントを管理 base に使わない（`/shop/...` → `/shop/login` を防ぐ）
 *
 * @param pathname        現在の pathname
 * @param cachedAdminBase キャッシュ済み管理 base。未取得なら既定 `admin`
 */
export function resolveAdminLoginRedirectForUnauthorized(
  pathname: string,
  cachedAdminBase: string | null,
): string | null {
  const base = cachedAdminBase ?? DEFAULT_ADMIN_BASE_PATH;
  if (!isAdminPathname(pathname, base)) {
    return null;
  }
  const loginHref = adminHref('/admin/login', base);
  if (pathname === loginHref || pathname.startsWith(`${loginHref}/`)) {
    return null;
  }

  return loginHref;
}

/**
 * 実 pathname をメタ／ナビ照合用の正規形 `/admin/...` に変換する
 * （第1セグメントを admin に置き換える）
 *
 * @param pathname URL pathname
 */
export function toCanonicalAdminPathname(pathname: string): string {
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length === 0) {
    return pathname;
  }
  const rest = parts.slice(1);
  return rest.length === 0 ? '/admin' : `/admin/${rest.join('/')}`;
}

/**
 * 管理 pathname からベースを除いた残り（先頭スラッシュ付き）
 *
 * @param pathname URL pathname
 * @param base 管理ベースパス
 */
export function adminPathSuffix(pathname: string, base: string): string {
  const b = resolveShocotteAdminPath(base);
  const prefix = `/${b}`;
  if (pathname === prefix) {
    return '/';
  }
  if (pathname.startsWith(`${prefix}/`)) {
    return pathname.slice(prefix.length) || '/';
  }
  return pathname;
}
