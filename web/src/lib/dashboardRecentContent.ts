import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { match } from 'ts-pattern';

/** ダッシュボード recent 行 */
export interface DashboardRecentRow {
  id: number;
  title: string;
  slug: string;
  type: string;
}

/** recent コンテンツの編集パス */
export function dashboardRecentEditPath(row: DashboardRecentRow): string {
  return match(row.type)
    .with('article', () => `/admin/articles/${row.id}`)
    .with('page', () => `/admin/pages/${row.id}`)
    .otherwise(() => '/admin/dashboard');
}

/** recent コンテンツの種別ラベル */
export function dashboardRecentTypeLabel(
  t: AdminTranslateFn,
  type: string,
): string {
  return match(type)
    .with('article', () => t('ui.dashboard.contentTypeArticle'))
    .with('page', () => t('ui.dashboard.contentTypePage'))
    .otherwise(() => type);
}
