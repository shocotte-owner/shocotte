import type { AdminArticleRow } from '@/components/admin/ArticleAdminList';
import { getApiErrorState } from '@/hooks/useAdminList';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { moveAdminOrder, type AdminOrderMove } from '@/lib/adminOrder';
import { apiGet, apiMutate } from '@/lib/browserClient';
import { useEffect, useMemo, useState } from 'react';

/** 表示順 API のスナップショット */
type ArticleOrderSnapshot = {
  orderedIds: number[];
  revision: string;
};

/** 表示順の記事取得 API レスポンス */
type ArticleOrderItems = {
  items: AdminArticleRow[];
};

/** ID 配列の現在ページ範囲 */
function pageIds(
  orderedIds: number[],
  page: number,
  perPage: number,
): number[] {
  const start = (Math.max(1, page) - 1) * perPage;
  return orderedIds.slice(start, start + perPage);
}

/** ID 配列の現在ページ範囲を参照安定させる */
function usePageIds(orderedIds: number[], page: number, perPage: number) {
  return useMemo(
    () => pageIds(orderedIds, page, perPage),
    [orderedIds, page, perPage],
  );
}

/** 保存前後の ID 列を比較する */
function compareOrder(orderedIds: number[], baselineIds: number[]) {
  const dirty =
    orderedIds.length !== baselineIds.length ||
    orderedIds.some((id, index) => id !== baselineIds[index]);

  /** 記事の全体位置を返す */
  function indexOf(id: number): number {
    return orderedIds.indexOf(id);
  }

  return { dirty, indexOf };
}

/** 表示順ページ行を取得する */
async function fetchOrderItems(ids: number[]): Promise<AdminArticleRow[]> {
  if (ids.length === 0) {
    return [];
  }

  const query = new URLSearchParams();
  ids.forEach((id) => query.append('ids[]', String(id)));
  const response = await apiGet<ArticleOrderItems>(
    `/admin/articles/order/items?${query.toString()}`,
  );

  return response.items;
}

/** 現在ページの記事行を ID 順に取得する */
function useArticleOrderRows({
  ordering,
  ids,
  t,
}: {
  ordering: boolean;
  ids: number[];
  t: AdminTranslateFn;
}) {
  const [rows, setRows] = useState<AdminArticleRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const idsKey = ids.join(',');
  const rowIdsKey = rows.map((row) => row.id).join(',');

  useEffect(() => {
    if (!ordering || idsKey === rowIdsKey) {
      return;
    }
    let active = true;
    setLoading(true);
    void fetchOrderItems(ids)
      .then((items) => {
        if (active) {
          setRows(items);
          setBanner(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setRows([]);
          setBanner(getApiErrorState(err, t).banner);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [ids, idsKey, ordering, rowIdsKey, t]);

  /** 取得済み行を破棄する */
  function clear() {
    setRows([]);
  }

  return { rows, loading, banner, clear };
}

/** 既存記事一覧へ追加する表示順編集 state */
export function useArticleOrderMode({
  page,
  perPage,
  setPage,
  t,
}: {
  page: number;
  perPage: number;
  setPage: (page: number) => void;
  t: AdminTranslateFn;
}) {
  const [ordering, setOrdering] = useState(false);
  const [orderedIds, setOrderedIds] = useState<number[]>([]);
  const [baselineIds, setBaselineIds] = useState<number[]>([]);
  const [revision, setRevision] = useState('');
  const [snapshotLoading, setSnapshotLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  const currentIds = usePageIds(orderedIds, page, perPage);
  const currentRows = useArticleOrderRows({ ordering, ids: currentIds, t });
  const comparison = compareOrder(orderedIds, baselineIds);

  /** 表示順編集へ入る */
  async function enter() {
    setOrdering(true);
    setSnapshotLoading(true);
    setBanner(null);
    try {
      const snapshot = await apiGet<ArticleOrderSnapshot>(
        '/admin/articles/order',
      );
      setOrderedIds(snapshot.orderedIds);
      setBaselineIds(snapshot.orderedIds);
      setRevision(snapshot.revision);
      currentRows.clear();
    } catch (err) {
      setOrdering(false);
      setBanner(getApiErrorState(err, t).banner);
    } finally {
      setSnapshotLoading(false);
    }
  }

  /** 表示順を移動する */
  function move(id: number, direction: AdminOrderMove) {
    const moved = moveAdminOrder(orderedIds, id, direction, perPage);
    if (moved === null) {
      return;
    }

    currentRows.clear();
    setOrderedIds(moved.orderedIds);
    setPage(moved.page);
    setBanner(null);
  }

  /** 変更を破棄する */
  function discard() {
    setOrderedIds(baselineIds);
    currentRows.clear();
    setBanner(null);
  }

  /** 表示順を保存する */
  async function save(): Promise<boolean> {
    setBusy(true);
    setBanner(null);
    try {
      await apiMutate('PUT', '/admin/articles/order', {
        orderedIds,
        revision,
      });
      const snapshot = await apiGet<ArticleOrderSnapshot>(
        '/admin/articles/order',
      );
      setOrderedIds(snapshot.orderedIds);
      setBaselineIds(snapshot.orderedIds);
      setRevision(snapshot.revision);

      return true;
    } catch (err) {
      setBanner(getApiErrorState(err, t).banner);

      return false;
    } finally {
      setBusy(false);
    }
  }

  /** 通常一覧へ戻る */
  function leave() {
    if (!comparison.dirty) {
      setOrdering(false);
      currentRows.clear();
      setBanner(null);
    }
  }

  return {
    ordering,
    rows: currentRows.rows,
    total: orderedIds.length,
    loading: snapshotLoading || currentRows.loading,
    busy,
    banner: banner ?? currentRows.banner,
    dirty: comparison.dirty,
    indexOf: comparison.indexOf,
    enter,
    move,
    discard,
    save,
    leave,
  };
}

/** 記事表示順編集 hook の戻り値 */
export type ArticleOrderMode = ReturnType<typeof useArticleOrderMode>;
