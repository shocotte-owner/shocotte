import type { Ability } from '@/lib/types';
import type { EcOrderSummary } from '@/modules/ec/types';

/** ダッシュボードに出す直近注文の上限 */
export const DASHBOARD_RECENT_ORDERS_LIMIT = 5;

/**
 * 直近注文セクションを出してよいか
 *
 * @param abilities 操作者の ability
 */
export function canViewDashboardRecentOrders(
  abilities: readonly Ability[],
): boolean {
  return abilities.includes('ec.orders.manage');
}

/**
 * 一覧 API の先頭からダッシュボード用に切り出す
 *
 * @param rows 注文行
 * @param limit 上限
 */
export function takeDashboardRecentOrders(
  rows: readonly EcOrderSummary[],
  limit: number = DASHBOARD_RECENT_ORDERS_LIMIT,
): EcOrderSummary[] {
  return rows.slice(0, limit);
}
