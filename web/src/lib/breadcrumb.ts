/**
 * 公開パンくず — items 組み立て
 */
import type { SiteSettings } from '@/lib/siteSettingsShared';
import { settingFlag } from '@/lib/siteSettingsShared';

/** パンくず 1 段（最終段は href なし） */
export type BreadcrumbItem = {
  label: string;
  href?: string;
};

/**
 * パンくず設定が ON か
 *
 * @param settings 公開 settings
 */
export function isBreadcrumbEnabled(settings: SiteSettings): boolean {
  return settingFlag(settings.breadcrumbEnabled);
}

/**
 * サイト名を先頭に付けたパンくずを返す。OFF なら null
 *
 * @param settings 公開 settings
 * @param trail    サイト名以外の段（最終段は href なし）
 */
export function buildBreadcrumbItems(
  settings: SiteSettings,
  trail: BreadcrumbItem[],
): BreadcrumbItem[] | null {
  if (!isBreadcrumbEnabled(settings) || trail.length === 0) {
    return null;
  }

  const siteName = settings.siteName?.trim() || 'Shocotte';

  return [{ label: siteName, href: '/' }, ...trail];
}
