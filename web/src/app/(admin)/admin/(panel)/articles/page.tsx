'use client';

import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminContentListFilters } from '@/components/admin/AdminContentListFilters';
import { AdminListDeleteDialog } from '@/components/admin/AdminListDeleteDialog';
import { AdminPaginatedListSection } from '@/components/admin/AdminPaginatedListSection';
import {
  ArticleAdminList,
  type AdminArticleRow,
} from '@/components/admin/ArticleAdminList';
import {
  ArticleOrderToolbar,
  ArticlePageActions,
} from '@/components/admin/ArticleOrderControls';
import { AdminPageSection } from '@/components/admin/ui';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useAdminContentListPage } from '@/hooks/useAdminContentListPage';
import {
  useArticleOrderMode,
  type ArticleOrderMode,
} from '@/hooks/useArticleOrderMode';
import { useArticleQuickPublish } from '@/hooks/useArticleQuickPublish';
import { storeAdminFlash } from '@/lib/adminFlash';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { useState } from 'react';

/** 記事一覧のメッセージ */
function articleListMessages(t: AdminTranslateFn) {
  return {
    emptyMessage: t('ui.lists.noPosts'),
    deleteSuccessMessage: t('ui.flash.postDeleted'),
  };
}

/** 管理画面の記事一覧 */
export default function AdminArticlesPage() {
  const page = useAdminContentListPage<AdminArticleRow>({
    path: '/admin/articles',
    resolveMessages: articleListMessages,
  });
  const publish = useArticleQuickPublish(page.list.reload);
  const [banner, setBanner] = useState<string | null>(null);
  const order = useArticleOrderMode({
    page: page.list.page,
    perPage: page.list.perPage,
    setPage: page.list.setPage,
    t: page.t,
  });

  /** 表示順編集へ入る */
  async function enterOrderMode() {
    if (
      page.filters.q.trim() !== '' ||
      page.filters.status !== '' ||
      page.sort.sort !== ''
    ) {
      setBanner(page.t('ui.lists.articleOrderFilterBlocksEdit'));
      return;
    }

    setBanner(null);
    await order.enter();
  }

  /** 表示順を保存する */
  async function saveOrder() {
    if (await order.save()) {
      await page.list.reload();
      storeAdminFlash(page.t('ui.lists.articleOrderSaved'));
    }
  }

  return (
    <AdminPageSection
      actions={
        <ArticlePageActions
          ordering={order.ordering}
          onEnter={() => void enterOrderMode()}
          t={page.t}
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
      <ArticleListContent
        page={page}
        publish={publish}
        order={order}
        onSave={() => void saveOrder()}
      />
    </AdminPageSection>
  );
}

/** 記事一覧の通常表示と表示順編集に共通する一覧領域 */
function ArticleListContent({
  page,
  publish,
  order,
  onSave,
}: {
  page: ReturnType<typeof useAdminContentListPage<AdminArticleRow>>;
  publish: ReturnType<typeof useArticleQuickPublish>;
  order: ArticleOrderMode;
  onSave: () => void;
}) {
  const rows = order.ordering ? order.rows : page.list.rows;

  return (
    <>
      <AdminContentListFilters
        {...page.filters}
        disabled={order.ordering}
        listSort={page.sort}
      />
      <ArticleOrderToolbar order={order} onSave={onSave} t={page.t} />
      <AdminPaginatedListSection
        list={{
          rows,
          total: order.ordering ? order.total : page.list.total,
          loading: order.ordering ? order.loading : page.list.loading,
          emptyMessage: order.ordering
            ? page.t('ui.lists.articleOrderEmpty')
            : page.list.emptyMessage,
          links: page.list.links,
          followLink: page.list.followLink,
          perPage: page.list.perPage,
          onPerPageChange: page.list.setPerPage,
        }}
        t={page.t}
      >
        <ArticleAdminList
          rows={rows}
          listHref={page.list.listHref}
          onRemove={page.list.remove}
          onPublish={publish.publish}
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
          {...page.sort}
        />
      </AdminPaginatedListSection>
      <AdminListDeleteDialog
        open={page.list.confirmOpen}
        title={page.t('ui.confirm.deletePost.title')}
        message={page.list.deleteConfirmMessage}
        busy={page.list.confirmBusy}
        onConfirm={() => void page.list.confirmDelete()}
        onCancel={page.list.cancelDelete}
      />
      <ConfirmDialog
        open={publish.publishConfirmOpen}
        title={publish.publishConfirmTitle}
        message={publish.publishConfirmMessage}
        confirmLabel={publish.publishConfirmLabel}
        busy={publish.publishBusy}
        onConfirm={() => void publish.confirmPublish()}
        onCancel={publish.cancelPublish}
      />
    </>
  );
}
