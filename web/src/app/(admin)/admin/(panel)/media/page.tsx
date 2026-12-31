'use client';

import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminListDeleteDialog } from '@/components/admin/AdminListDeleteDialog';
import {
  AdminMediaGrid,
  type MediaItemRow,
} from '@/components/admin/AdminMediaGrid';
import { AdminMediaListFilters } from '@/components/admin/AdminMediaListFilters';
import { AdminMediaUpload } from '@/components/admin/AdminMediaUpload';
import { AdminPaginatedListSection } from '@/components/admin/AdminPaginatedListSection';
import { AdminPageSection } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useAdminList } from '@/hooks/useAdminList';
import { useMemo, useState } from 'react';

/** メディアライブラリ管理 */
export default function AdminMediaPage() {
  const { t } = useAdminI18n();
  const [filterQ, setFilterQ] = useState('');
  const [filterMime, setFilterMime] = useState('');
  const [sort, setSort] = useState('createdAt');
  const [dir, setDir] = useState('desc');
  const listQuery = useMemo(
    () => ({
      q: filterQ || undefined,
      mime: filterMime || undefined,
      sort,
      dir,
    }),
    [filterQ, filterMime, sort, dir],
  );

  const list = useAdminList<MediaItemRow>({
    path: '/admin/media',
    query: listQuery,
    emptyMessage: t('ui.lists.noMedia'),
    deleteSuccessMessage: t('ui.flash.mediaDeleted'),
  });

  return (
    <AdminPageSection actions={<AdminMediaUpload onUploaded={list.reload} />}>
      {list.error && <AdminAlertBanner tone='error' message={list.error} />}

      <AdminMediaListFilters
        q={filterQ}
        mime={filterMime}
        sort={sort}
        dir={dir}
        onChange={({ q, mime, sort: nextSort, dir: nextDir }) => {
          setFilterQ(q);
          setFilterMime(mime);
          setSort(nextSort);
          setDir(nextDir);
        }}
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
        <AdminMediaGrid items={list.rows} onRemove={list.remove} />
      </AdminPaginatedListSection>

      <AdminListDeleteDialog
        open={list.confirmOpen}
        title={t('ui.confirm.deleteMedia.title')}
        message={list.deleteConfirmMessage}
        busy={list.confirmBusy}
        onConfirm={() => void list.confirmDelete()}
        onCancel={list.cancelDelete}
      />
    </AdminPageSection>
  );
}
