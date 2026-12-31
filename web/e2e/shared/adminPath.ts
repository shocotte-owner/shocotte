import { adminHref, DEFAULT_ADMIN_BASE_PATH } from '@/lib/adminPath';
import type { APIRequestContext, Page } from '@playwright/test';

/** 管理ベースパスの既定（lib と同一） */
export const DEFAULT_E2E_ADMIN_BASE = DEFAULT_ADMIN_BASE_PATH;

let cachedBase: string | null = null;

/**
 * Core API から管理ベースパスを取得する
 *
 * @param request Playwright request（page.request 可）
 */
export async function fetchE2eAdminBasePath(
  request: APIRequestContext,
): Promise<string> {
  if (cachedBase) {
    return cachedBase;
  }
  const res = await request.get('/api/admin/base-path');
  if (!res.ok()) {
    return DEFAULT_E2E_ADMIN_BASE;
  }
  const data = (await res.json()) as { path?: string };
  cachedBase =
    typeof data.path === 'string' && data.path.trim() !== ''
      ? data.path.trim().toLowerCase()
      : DEFAULT_E2E_ADMIN_BASE;
  return cachedBase;
}

/**
 * E2E 用にキャッシュを捨てる（カスタム path 切替後）
 */
export function clearE2eAdminBasePathCache(): void {
  cachedBase = null;
}

/**
 * 管理画面 URL を組み立てる（`adminHref` に委譲）
 *
 * @param path `/admin/...` 正規形または相対
 * @param base ベースパス
 */
export function e2eAdminHref(path: string, base: string): string {
  return adminHref(path, base);
}

/**
 * page から管理ベースを解決して href を返す
 *
 * @param page Playwright page
 * @param path `/admin/...` 正規形
 */
export async function adminGotoPath(page: Page, path: string): Promise<string> {
  const base = await fetchE2eAdminBasePath(page.request);
  return e2eAdminHref(path, base);
}
