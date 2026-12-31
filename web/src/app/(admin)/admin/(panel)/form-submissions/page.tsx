'use client';

import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminFormSubmissionListFilters } from '@/components/admin/AdminFormSubmissionListFilters';
import { AdminPaginatedListSection } from '@/components/admin/AdminPaginatedListSection';
import {
  FormSubmissionAdminList,
  FormSubmissionDetail,
  type FormSubmissionRow,
} from '@/components/admin/FormSubmissionAdminList';
import { AdminPageSection } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { usePaginatedList } from '@/hooks/usePaginatedList';
import { apiGet } from '@/lib/browserClient';
import type { AdminListSortProps } from '@/lib/listSort';
import { useMemo, useState } from 'react';

/** フォーム送信の受信箱 */
export default function AdminFormSubmissionsPage() {
  const { t } = useAdminI18n();
  const [filterFormSlug, setFilterFormSlug] = useState('');
  const [sort, setSort] = useState('id');
  const [dir, setDir] = useState('asc');

  const listQuery = useMemo(
    () => ({
      formSlug: filterFormSlug || undefined,
      sort: sort || undefined,
      dir: dir || undefined,
    }),
    [filterFormSlug, sort, dir],
  );

  const list = usePaginatedList<FormSubmissionRow>({
    path: '/admin/form-submissions',
    query: listQuery,
  });

  const [detail, setDetail] = useState<FormSubmissionRow | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);

  /** 列ヘッダーソートの変更 */
  function onSortChange({
    sort: nextSort,
    dir: nextDir,
  }: {
    sort: string;
    dir: 'asc' | 'desc';
  }) {
    setSort(nextSort);
    setDir(nextDir);
  }

  const sortProps: AdminListSortProps = {
    sort,
    dir,
    onSort: onSortChange,
  };

  /** 指定IDの送信詳細を取得して表示する */
  async function open(id: number) {
    setDetailError(null);
    try {
      const s = await apiGet<FormSubmissionRow>(
        `/admin/form-submissions/${id}`,
      );
      setDetail(s);
      list.updateRow(id, { viewedAt: s.viewedAt });
    } catch (err) {
      setDetailError(getApiErrorState(err, t).banner);
    }
  }

  return (
    <AdminPageSection>
      {list.error && <AdminAlertBanner tone='error' message={list.error} />}
      {detailError && <AdminAlertBanner tone='error' message={detailError} />}

      <AdminFormSubmissionListFilters
        formSlug={filterFormSlug}
        listSort={sortProps}
        onChange={({ formSlug }) => {
          setFilterFormSlug(formSlug);
        }}
      />

      <AdminPaginatedListSection
        list={{
          rows: list.rows,
          total: list.total,
          loading: list.loading,
          emptyMessage: t('ui.lists.noSubmissions'),
          links: list.links,
          followLink: list.followLink,
          perPage: list.perPage,
          onPerPageChange: list.setPerPage,
        }}
        t={t}
      >
        <div className='space-y-4 md:grid md:grid-cols-[1fr_320px] md:gap-6 md:space-y-0'>
          <FormSubmissionAdminList
            rows={list.rows}
            onOpen={(id) => void open(id)}
            {...sortProps}
          />
          {detail && <FormSubmissionDetail detail={detail} />}
        </div>
      </AdminPaginatedListSection>
    </AdminPageSection>
  );
}
