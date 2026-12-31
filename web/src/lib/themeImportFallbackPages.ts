import { useAdminI18n } from '@/hooks/useAdminI18n';

/** ThemePackage.pages / memberPages のフォールバックキー */
export type ThemeImportFallbackPageKey =
  | 'home'
  | 'topPage'
  | 'articleList'
  | 'articleDetail'
  | 'staticPage'
  | 'articlesHub'
  | 'formPage'
  | 'memberLogin'
  | 'memberRegister'
  | 'memberForgotPassword'
  | 'memberResetPassword'
  | 'memberAccount'
  | 'ecProductList'
  | 'ecProductDetail'
  | 'ecCart'
  | 'ecCheckout'
  | 'ecOrderComplete'
  | 'ecOrderHistory'
  | 'ecOrderDetail';

const FALLBACK_PAGE_KEYS = new Set<string>([
  'home',
  'topPage',
  'articleList',
  'articleDetail',
  'staticPage',
  'articlesHub',
  'formPage',
  'memberLogin',
  'memberRegister',
  'memberForgotPassword',
  'memberResetPassword',
  'memberAccount',
  'ecProductList',
  'ecProductDetail',
  'ecCart',
  'ecCheckout',
  'ecOrderComplete',
  'ecOrderHistory',
  'ecOrderDetail',
]);

/**
 * フォールバックページキーの表示ラベルを返す
 *
 * @param key ThemePackage.pages キー
 * @param t 管理画面翻訳関数
 */
export function themeImportFallbackPageLabel(
  key: string,
  t: ReturnType<typeof useAdminI18n>['t'],
): string {
  if (!FALLBACK_PAGE_KEYS.has(key)) {
    return key;
  }

  return t(`ui.settings.themeImport.fallbackPages.${key}`);
}
