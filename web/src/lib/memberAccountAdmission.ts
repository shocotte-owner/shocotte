/**
 * 会員マイページの SSR 准入先
 *
 * @param user fetchSession の user（未ログインは null）
 * @returns リダイレクト先。null ならマイページを描画
 */
export function memberAccountAdmissionRedirect(
  user: { canAccessBackend?: boolean } | null,
): string | null {
  if (user?.canAccessBackend === true) {
    return '/';
  }

  if (user === null) {
    return '/member/login?redirect=/member/account';
  }

  return null;
}
