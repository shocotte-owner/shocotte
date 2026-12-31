import { toCanonicalAdminPathname } from '@/lib/adminPath';
import { intlDisplayLocale } from '@/lib/intlDisplayLocale';
import type { AuthUser } from '@/lib/types';
import { match } from 'ts-pattern';

/**
 * 管理 i18n コンテキストを作り直す根拠（user オブジェクトの参照は見ない）
 *
 * @param user セッションユーザー
 */
export function adminI18nUserMemoKey(
  user: AuthUser | null | undefined,
): string {
  return `${user?.id ?? ''}:${user?.resolvedAdminLocale ?? ''}`;
}

/** 管理 UI 翻訳関数 */
export type AdminTranslateFn = (
  key: string,
  params?: Record<string, string | number>,
) => string;

/** 翻訳文字列に `{key}` プレースホルダを埋め込む */
export function interpolateTranslation(
  text: string,
  params?: Record<string, string | number>,
): string {
  if (!params) {
    return text;
  }

  return Object.entries(params).reduce(
    (acc, [key, value]) =>
      acc.replace(new RegExp(`\\{${key}\\}`, 'g'), String(value)),
    text,
  );
}

/** pathname から pageMeta キー（ui.pageMeta.{key}）を解決 */
export function resolveAdminPageMetaKey(pathname: string): string {
  const canonical = toCanonicalAdminPathname(pathname);
  const staticMap: Record<string, string> = {
    '/admin/dashboard': 'dashboard',
    '/admin/security': 'security',
    '/admin/articles': 'articles',
    '/admin/articles/new': 'articlesNew',
    '/admin/pages': 'pages',
    '/admin/pages/new': 'pagesNew',
    '/admin/top': 'top',
    '/admin/media': 'media',
    '/admin/taxonomy': 'taxonomy',
    '/admin/users': 'users',
    '/admin/users/new': 'usersNew',
    '/admin/users/backend': 'usersBackend',
    '/admin/users/customers': 'usersCustomers',
    '/admin/form-submissions': 'formSubmissions',
    '/admin/activity': 'activity',
    '/admin/modules': 'modules',
    '/admin/settings': 'settings',
    '/admin/settings/general': 'settingsGeneral',
    '/admin/settings/theme': 'settingsTheme',
    '/admin/settings/member': 'settingsMember',
    '/admin/settings/public-locale': 'settingsPublicLocale',
    '/admin/settings/mail': 'settingsMail',
    '/admin/settings/nav': 'settingsNav',
    '/admin/settings/footer': 'settingsFooter',
    '/admin/settings/not-found': 'settingsNotFound',
    '/admin/settings/mcp': 'settingsMcp',
    '/admin/settings/initialize': 'settingsInitialize',
    '/admin/rbac': 'rbac',
    '/admin/ec': 'ec',
    '/admin/ec/settings': 'ecSettings',
    '/admin/ec/mail': 'ecMail',
    '/admin/ec/products': 'ecProducts',
    '/admin/ec/products/new': 'ecProductsNew',
    '/admin/ec/orders': 'ecOrders',
    '/admin/ec/reports': 'ecReports',
  };

  if (staticMap[canonical]) {
    return staticMap[canonical];
  }

  if (/^\/admin\/articles\/\d+$/.test(canonical)) {
    return 'articlesEdit';
  }

  if (/^\/admin\/pages\/\d+$/.test(canonical)) {
    return 'pagesEdit';
  }

  if (/^\/admin\/users\/\d+$/.test(canonical)) {
    return 'usersEdit';
  }

  if (/^\/admin\/ec\/products\/\d+$/.test(canonical)) {
    return 'ecProductsEdit';
  }

  if (/^\/admin\/ec\/orders\/\d+\/documents\/(slip|receipt)$/.test(canonical)) {
    return 'ecOrderDocument';
  }

  if (/^\/admin\/ec\/orders\/\d+$/.test(canonical)) {
    return 'ecOrdersDetail';
  }

  return 'fallback';
}

/** パスからページタイトル・説明を取得 */
export function getAdminPageMeta(
  pathname: string,
  t: AdminTranslateFn,
): { title: string; description: string } {
  const key = resolveAdminPageMetaKey(pathname);

  return {
    title: t(`ui.pageMeta.${key}.title`),
    description: t(`ui.pageMeta.${key}.description`),
  };
}

/** ISO 日時を管理一覧用に整形（表示形は Admin locale、TZ は APP_TIMEZONE） */
export function formatAdminDateTime(
  iso: string,
  displayLocale: string,
  appTimezone: string,
): string {
  return new Date(iso).toLocaleString(intlDisplayLocale(displayLocale), {
    timeZone: appTimezone,
  });
}

/** ISO 日時の日付部分を管理一覧用に整形（表示形は Admin locale、TZ は APP_TIMEZONE） */
export function formatAdminDate(
  iso: string,
  displayLocale: string,
  appTimezone: string,
): string {
  return new Date(iso).toLocaleDateString(intlDisplayLocale(displayLocale), {
    timeZone: appTimezone,
  });
}

/** 操作履歴 action slug の表示ラベル */
export function translateActivityAction(
  t: AdminTranslateFn,
  action: string,
): string {
  const key = `ui.activity.actions.${action}`;
  const result = t(key);

  return result === key ? action : result;
}

/** status / pageType / roles 等の enum ラベルを翻訳 */
export function translateAdminEnum(
  t: AdminTranslateFn,
  section: 'status' | 'pageType' | 'roles',
  value: string,
): string {
  const key = `ui.${section}.${value}`;
  const result = t(key);

  return result === key ? value : result;
}

/**
 * 管理ユーザー一覧などのロール表示
 *
 * カスタム割当は API の roleName（roles.name）。builtin は RoleSlug の i18n
 */
export function adminUserRoleLabel(
  t: AdminTranslateFn,
  user: { role: string; roleName?: string | null },
): string {
  if (user.roleName != null && user.roleName !== '') {
    return user.roleName;
  }

  return translateAdminEnum(t, 'roles', user.role);
}

/** 記事の公開範囲ラベル */
export function translateArticleVisibility(
  t: AdminTranslateFn,
  value: string,
): string {
  return match(value)
    .with('public', () => t('ui.status.publicArticle'))
    .with('member', () => t('ui.status.memberOnly'))
    .otherwise(() => value);
}

/** 固定ページの公開範囲ラベル */
export function translatePageVisibility(
  t: AdminTranslateFn,
  value: string,
): string {
  return match(value)
    .with('public', () => t('ui.status.publicPage'))
    .with('member', () => t('ui.status.memberOnly'))
    .otherwise(() => value);
}
