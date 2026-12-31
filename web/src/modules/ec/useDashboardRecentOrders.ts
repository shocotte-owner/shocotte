import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { apiGet } from '@/lib/browserClient';
import { withListQuery } from '@/lib/pagination';
import type { Ability, Paginated } from '@/lib/types';
import {
  canViewDashboardRecentOrders,
  takeDashboardRecentOrders,
} from '@/modules/ec/dashboardRecentOrders';
import type { EcOrderSummary } from '@/modules/ec/types';
import { useEffect, useState } from 'react';

/** ダッシュボード直近注文の読込状態 */
export type DashboardRecentOrdersState = {
  enabled: boolean;
  rows: EcOrderSummary[];
  loading: boolean;
  error: string | null;
};

/**
 * ec.orders.manage があるときだけ直近注文を取る
 *
 * @param abilities 操作者の ability
 */
export function useDashboardRecentOrders(
  abilities: readonly Ability[],
): DashboardRecentOrdersState {
  const { t } = useAdminI18n();
  const enabled = canViewDashboardRecentOrders(abilities);
  const [rows, setRows] = useState<EcOrderSummary[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      setRows([]);
      setLoading(false);
      setError(null);

      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    const path = withListQuery('/admin/ec/orders', {
      perPage: '10',
      sort: 'createdAt',
      dir: 'desc',
    });

    apiGet<Paginated<EcOrderSummary>>(path)
      .then((res) => {
        if (cancelled) {
          return;
        }
        setRows(takeDashboardRecentOrders(res.data));
      })
      .catch((err) => {
        if (cancelled) {
          return;
        }
        setError(getApiErrorState(err, t).banner);
        setRows([]);
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, t]);

  return { enabled, rows, loading, error };
}
