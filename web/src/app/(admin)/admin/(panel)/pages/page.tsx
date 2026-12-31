'use client';

import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminContentListFilters } from '@/components/admin/AdminContentListFilters';
import { AdminListDeleteDialog } from '@/components/admin/AdminListDeleteDialog';
import { AdminPaginatedListSection } from '@/components/admin/AdminPaginatedListSection';
import {
  PageAdminList,
  type AdminPageRow,
} from '@/components/admin/PageAdminList';
import { AdminButtonLink, AdminPageSection } from '@/components/admin/ui';
import { useAdminContentListPage } from '@/hooks/useAdminContentListPage';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';

/** 固定ページ一覧のメッセージ */
function pageListMessages(t: AdminTranslateFn) {
  return {
    emptyMessage: t('ui.lists.noPages'),
    deleteSuccessMessage: t('ui.flash.pageDeleted'),
    deleteConfirmMessage: t('ui.confirm.deletePage.message'),
  };
}

/** 管理画面の固定ページ一覧 */
export default function AdminPagesPage() {
  const { t, list, filters, sort } = useAdminContentListPage<AdminPageRow>({
    path: '/admin/pages',
    resolveMessages: pageListMessages,
    initialSort: { sort: 'id', dir: 'asc' },
  });

  return (
    <AdminPageSection
      actions={
        <AdminButtonLink href='/admin/pages/new' className='w-full sm:w-auto'>
          {t('ui.common.createNew')}
        </AdminButtonLink>
      }
    >
      {list.error && <AdminAlertBanner tone='error' message={list.error} />}

      <AdminContentListFilters
        {...filters}
        listSort={sort}
        chronologicalSortKey='id'
        showDefaultSortOption={false}
      />

      <AdminPaginatedListSection
        list={{
          rows: list.rows,
          total: list.total,
          loading: list.loading,
          emptyMessage: list.emptyMessage,
          links: list.links,
          followLink: list.followLink,
          perPage: list.perPage,
          onPerPageChange: list.setPerPage,
        }}
        t={t}
      >
        <PageAdminList
          rows={list.rows}
          listHref={list.listHref}
          onRemove={list.remove}
          {...sort}
        />
      </AdminPaginatedListSection>

      <AdminListDeleteDialog
        open={list.confirmOpen}
        title={t('ui.confirm.deletePage.title')}
        message={list.deleteConfirmMessage}
        busy={list.confirmBusy}
        onConfirm={() => void list.confirmDelete()}
        onCancel={list.cancelDelete}
      />
    </AdminPageSection>
  );
}
