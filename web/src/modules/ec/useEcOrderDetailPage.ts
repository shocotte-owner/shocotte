import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { storeAdminFlash } from '@/lib/adminFlash';
import { apiGet, apiMutate } from '@/lib/browserClient';
import type { EcOrderStatus } from '@/modules/ec/ecOrderStatus';
import type { EcOrderDetail } from '@/modules/ec/types';
import { useCallback, useEffect, useState } from 'react';

/** 管理 i18n の翻訳関数 */
type TranslateFn = ReturnType<typeof useAdminI18n>['t'];

/** 注文詳細を取得する */
async function fetchOrderDetail(
  orderId: number,
  t: TranslateFn,
): Promise<{ order: EcOrderDetail | null; error: string | null }> {
  try {
    return {
      order: await apiGet<EcOrderDetail>(`/admin/ec/orders/${orderId}`),
      error: null,
    };
  } catch (err) {
    return { order: null, error: getApiErrorState(err, t).banner };
  }
}

/** 注文詳細の読込・遷移・管理キャンセル・運用者備考 */
export function useEcOrderDetailPage(orderId: number) {
  const { t, locale, formatDateTime } = useAdminI18n();
  const [order, setOrder] = useState<EcOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingTarget, setPendingTarget] = useState<EcOrderStatus | null>(
    null,
  );
  const [pendingCancel, setPendingCancel] = useState(false);

  /** 詳細を再取得 */
  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const result = await fetchOrderDetail(orderId, t);
    setOrder(result.order);
    setLoadError(result.error);
    setLoading(false);
  }, [orderId, t]);

  useEffect(() => {
    void load();
  }, [load]);

  /** 遷移を確定する */
  async function confirmTransition() {
    if (pendingTarget === null) {
      return;
    }
    await mutateOrder(
      setBusy,
      setBanner,
      setOrder,
      t,
      'POST',
      `/admin/ec/orders/${orderId}/transitions`,
      { status: pendingTarget },
      'ui.ec.orderTransitioned',
      () => setPendingTarget(null),
    );
  }

  /** 管理キャンセルを確定する */
  async function confirmCancel() {
    await mutateOrder(
      setBusy,
      setBanner,
      setOrder,
      t,
      'POST',
      `/admin/ec/orders/${orderId}/cancellations`,
      { statusDetail: 'admin_stopped' },
      'ui.ec.orderCancelled',
      () => setPendingCancel(false),
    );
  }

  /** 運用者備考を保存する */
  async function saveAdminNote(note: string) {
    await mutateOrder(
      setBusy,
      setBanner,
      setOrder,
      t,
      'PUT',
      `/admin/ec/orders/${orderId}/admin-note`,
      { adminNote: note },
      'ui.ec.orderAdminNoteSaved',
    );
  }

  return {
    t,
    locale,
    formatDateTime,
    order,
    loading,
    loadError,
    banner,
    busy,
    pendingTarget,
    setPendingTarget,
    confirmTransition,
    pendingCancel,
    setPendingCancel,
    confirmCancel,
    saveAdminNote,
  };
}

/** 注文 mutate の共通処理 */
async function mutateOrder(
  setBusy: (v: boolean) => void,
  setBanner: (v: string | null) => void,
  setOrder: (v: EcOrderDetail | null) => void,
  t: TranslateFn,
  method: 'POST' | 'PUT',
  path: string,
  body: Record<string, unknown>,
  flashKey: string,
  onSettled?: () => void,
): Promise<void> {
  setBusy(true);
  setBanner(null);
  try {
    const updated = await apiMutate<EcOrderDetail>(method, path, body);
    if (updated !== null) {
      setOrder(updated);
    }
    storeAdminFlash(t(flashKey));
  } catch (err) {
    setBanner(getApiErrorState(err, t).banner);
  } finally {
    onSettled?.();
    setBusy(false);
  }
}
