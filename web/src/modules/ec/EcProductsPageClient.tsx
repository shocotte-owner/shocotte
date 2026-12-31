'use client';

import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminListDeleteDialog } from '@/components/admin/AdminListDeleteDialog';
import { AdminPaginatedListSection } from '@/components/admin/AdminPaginatedListSection';
import { AdminPageSection } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { storeAdminFlash } from '@/lib/adminFlash';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { apiMutate } from '@/lib/browserClient';
import {
  EcProductOrderToolbar,
  EcProductPageActions,
} from '@/modules/ec/EcProductOrderControls';
import { EcProductsListFilters } from '@/modules/ec/EcProductsListFilters';
import {
  displayProductName,
  EcProductsListView,
} from '@/modules/ec/EcProductsListView';
import { EcSubNavFrame } from '@/modules/ec/EcSubNavFrame';
import type { EcProduct } from '@/modules/ec/types';
import {
  type EcProductOrderMode,
  useEcProductOrderMode,
} from '@/modules/ec/useEcProductOrderMode';
import { useEcProductsListPage } from '@/modules/ec/useEcProductsListPage';
import { type Dispatch, type SetStateAction, useState } from 'react';

/** 商品一覧（作成・編集・削除・検索・ページネーション） */
export function EcProductsPageClient() {
  const { t, locale } = useAdminI18n();
  const page = useEcProductsListPage();
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<EcProduct | null>(null);
  const order = useEcProductOrderMode({
    page: page.list.page,
    perPage: page.list.perPage,
    setPage: page.list.setPage,
    t,
  });
  /** 表示順編集へ入る */
  async function enterOrderMode() {
    if (
      page.q.trim() !== '' ||
      page.published !== '' ||
      page.sort !== 'display'
    ) {
      setBanner(t('ui.ec.productOrderFilterBlocksEdit'));
      return;
    }

    setBanner(null);
    await order.enter();
  }

  /** 表示順を保存する */
  async function saveOrder() {
    if (await order.save()) {
      await page.list.reload();
      storeAdminFlash(t('ui.ec.productOrderSaved'));
    }
  }

  /** 削除確定 */
  async function confirmDelete() {
    if (pendingDelete === null) {
      return;
    }
    setBusy(true);
    setBanner(null);
    try {
      await apiMutate('DELETE', `/admin/ec/products/${pendingDelete.id}`);
      storeAdminFlash(t('ui.ec.productDeleted'));
      setPendingDelete(null);
      await page.list.reload();
    } catch (err) {
      setBanner(getApiErrorState(err, t).banner);
      setPendingDelete(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <EcSubNavFrame>
      <AdminPageSection
        title={t('ui.ec.productsHeading')}
        description={
          order.ordering
            ? t('ui.ec.productOrderDescription')
            : t('ui.pageMeta.ecProducts.description')
        }
        actions={
          <EcProductPageActions
            ordering={order.ordering}
            onEnter={() => void enterOrderMode()}
            t={t}
          />
        }
      >
        {!order.ordering && page.list.error ? (
          <AdminAlertBanner tone='error' message={page.list.error} />
        ) : null}
        {banner ? <AdminAlertBanner tone='error' message={banner} /> : null}
        {order.banner ? (
          <AdminAlertBanner tone='error' message={order.banner} />
        ) : null}
        <EcProductsListContent
          page={page}
          order={order}
          t={t}
          locale={locale}
          busy={busy}
          onSave={() => void saveOrder()}
          onDelete={setPendingDelete}
        />
        <AdminListDeleteDialog
          open={pendingDelete !== null}
          title={t('ui.ec.productDeleteTitle')}
          message={
            pendingDelete
              ? t('ui.ec.productDeleteMessage', {
                  name: displayProductName(pendingDelete, locale),
                })
              : ''
          }
          busy={busy}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setPendingDelete(null)}
        />
      </AdminPageSection>
    </EcSubNavFrame>
  );
}

/** 商品一覧の通常表示と表示順編集に共通する一覧領域 */
function EcProductsListContent({
  page,
  order,
  locale,
  busy,
  onSave,
  onDelete,
  t,
}: {
  page: ReturnType<typeof useEcProductsListPage>;
  order: EcProductOrderMode;
  locale: string;
  busy: boolean;
  onSave: () => void;
  onDelete: Dispatch<SetStateAction<EcProduct | null>>;
  t: AdminTranslateFn;
}) {
  const rows = order.ordering ? order.rows : page.list.rows;

  return (
    <>
      <EcProductsListFilters
        q={page.q}
        published={page.published}
        sort={page.sort}
        t={t}
        onChange={page.setFilters}
        disabled={order.ordering}
      />
      <EcProductOrderToolbar order={order} onSave={onSave} t={t} />
      <AdminPaginatedListSection
        list={{
          rows,
          total: order.ordering ? order.total : page.list.total,
          loading: order.ordering ? order.loading : page.list.loading,
          emptyMessage: order.ordering
            ? t('ui.ec.productOrderEmpty')
            : t('ui.ec.productsEmpty'),
          links: page.list.links,
          followLink: page.list.followLink,
          perPage: page.list.perPage,
          onPerPageChange: page.list.setPerPage,
        }}
        t={t}
        perPageId='ec-products-per-page'
      >
        <EcProductsListView
          items={rows}
          listHref={page.list.listHref}
          locale={locale}
          busy={order.ordering ? order.busy : busy}
          onDelete={onDelete}
          t={t}
          order={
            order.ordering
              ? {
                  busy: order.busy || order.loading,
                  total: order.total,
                  indexOf: order.indexOf,
                  move: order.move,
                }
              : undefined
          }
        />
      </AdminPaginatedListSection>
    </>
  );
}
