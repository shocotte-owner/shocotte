/** 管理一覧の 1 ページあたり件数（一覧ごとの cookie 保存） */

/** 管理一覧で選べる表示件数（API listPerPage.allowed 由来） */
export type AdminListPerPageOption = number;

/** 表示件数 cookie を分ける管理一覧スコープ */
export const ADMIN_LIST_PER_PAGE_SCOPES = [
  'articles',
  'pages',
  'media',
  'users-backend',
  'users-customers',
  'users-member-login-history',
  'activity',
  'form-submissions',
  'ec-orders',
  'ec-products',
  'ec-reports-payments',
] as const;

/** 管理一覧の cookie スコープ */
export type AdminListPerPageScope = (typeof ADMIN_LIST_PER_PAGE_SCOPES)[number];

const COOKIE_PREFIX = 'shocotte_admin_list_per_page_';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

/** 一覧 API path から cookie スコープを得る */
export function adminListPerPageScopeFromPath(
  path: string,
): AdminListPerPageScope {
  if (/^\/admin\/users\/\d+\/login-history(?:\?|$)/.test(path)) {
    return 'users-member-login-history';
  }

  if (path.startsWith('/admin/ec/reports/payments')) {
    return 'ec-reports-payments';
  }

  if (path.startsWith('/admin/ec/products')) {
    return 'ec-products';
  }

  if (path.startsWith('/admin/ec/orders')) {
    return 'ec-orders';
  }

  if (path.startsWith('/admin/users/backend')) {
    return 'users-backend';
  }

  if (path.startsWith('/admin/users/customers')) {
    return 'users-customers';
  }

  const match = path.match(/\/admin\/([^/?]+)/);
  const segment = match?.[1] ?? '';

  return isAdminListPerPageScope(segment) ? segment : 'articles';
}

/** スコープが許可された一覧か */
export function isAdminListPerPageScope(
  value: string,
): value is AdminListPerPageScope {
  return (ADMIN_LIST_PER_PAGE_SCOPES as readonly string[]).includes(value);
}

/** cookie 値が許可された件数か */
export function isAdminListPerPage(
  value: number,
  allowed: readonly number[],
): boolean {
  return allowed.includes(value);
}

/** 一覧スコープの cookie 名 */
function adminListPerPageCookieName(scope: AdminListPerPageScope): string {
  return `${COOKIE_PREFIX}${scope}`;
}

/** 管理一覧の表示件数を cookie から読む */
export function readAdminListPerPage(
  scope: AdminListPerPageScope,
  allowed: readonly number[],
  defaultPerPage: number,
): AdminListPerPageOption {
  if (typeof document === 'undefined') {
    return defaultPerPage;
  }

  const cookieName = adminListPerPageCookieName(scope);
  const match = document.cookie.match(
    new RegExp(`(^|;\\s*)${cookieName}=([^;]*)`),
  );
  const raw = match?.[2];
  const parsed = raw ? Number.parseInt(raw, 10) : NaN;

  return isAdminListPerPage(parsed, allowed) ? parsed : defaultPerPage;
}

/** 管理一覧の表示件数を cookie に保存 */
export function writeAdminListPerPage(
  scope: AdminListPerPageScope,
  perPage: AdminListPerPageOption,
): void {
  const cookieName = adminListPerPageCookieName(scope);
  document.cookie = `${cookieName}=${perPage}; path=/; max-age=${MAX_AGE_SECONDS}; samesite=lax`;
}
