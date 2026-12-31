const COOKIE_NAME = 'shocotte_admin_sidebar';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

/**
 * 管理サイドバーの開閉状態を cookie から読む（未設定時は開）
 */
export function readAdminSidebarOpen(): boolean {
  if (typeof document === 'undefined') {
    return true;
  }

  const match = document.cookie.match(
    new RegExp(`(^|;\\s*)${COOKIE_NAME}=([^;]*)`),
  );
  return match?.[2] !== 'closed';
}

/**
 * 管理サイドバーの開閉状態を cookie に保存
 */
export function writeAdminSidebarOpen(open: boolean): void {
  const value = open ? 'open' : 'closed';
  document.cookie = `${COOKIE_NAME}=${value}; path=/; max-age=${MAX_AGE_SECONDS}; samesite=lax`;
}
