/**
 * 会員向けショップページ（注文履歴・送付先など）の SSR 准入先
 *
 * @param user             fetchSession の user（未ログインは null）
 * @param loginRedirectPath ログイン後の戻り先（例: /shop/shipping）
 * @returns リダイレクト先。null ならページを描画
 */
export function memberShopMemberOnlyAdmissionRedirect(
  user: { canAccessBackend?: boolean } | null,
  loginRedirectPath: string,
): string | null {
  if (user?.canAccessBackend === true) {
    return '/';
  }

  if (user === null) {
    return `/member/login?redirect=${loginRedirectPath}`;
  }

  return null;
}

/**
 * 会員注文履歴ページの SSR 准入先
 *
 * @param user fetchSession の user（未ログインは null）
 */
export function memberShopOrdersAdmissionRedirect(
  user: { canAccessBackend?: boolean } | null,
): string | null {
  return memberShopMemberOnlyAdmissionRedirect(user, '/shop/orders');
}

/**
 * 会員送付先ページの SSR 准入先
 *
 * @param user fetchSession の user（未ログインは null）
 */
export function memberShopShippingAdmissionRedirect(
  user: { canAccessBackend?: boolean } | null,
): string | null {
  return memberShopMemberOnlyAdmissionRedirect(user, '/shop/shipping');
}
