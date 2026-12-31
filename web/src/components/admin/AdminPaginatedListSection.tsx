import { AdminListPaginationBar } from '@/components/admin/AdminListPaginationBar';
import {
  AdminEmpty,
  AdminListCount,
  AdminLoading,
} from '@/components/admin/ui';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import type { AdminListPerPageOption } from '@/lib/adminListPerPageCookie';
import type { PaginationLink } from '@/lib/types';
import type { ReactNode } from 'react';

/** AdminPaginatedListSection に渡す一覧 state */
export interface AdminPaginatedListSlice {
  rows: unknown[];
  total: number;
  loading: boolean;
  emptyMessage: string;
  links: PaginationLink[];
  followLink: (url: string | null) => void;
  perPage: AdminListPerPageOption;
  onPerPageChange: (perPage: AdminListPerPageOption) => void;
}

/** 管理一覧のロード・空・件数・ページネーション共通レイアウト */
export function AdminPaginatedListSection({
  list,
  t,
  children,
  perPageId,
}: {
  list: AdminPaginatedListSlice;
  t: AdminTranslateFn;
  children: ReactNode;
  perPageId?: string;
}) {
  if (list.loading) {
    return <AdminLoading label={t('ui.common.loading')} />;
  }

  if (list.rows.length === 0) {
    return <AdminEmpty message={list.emptyMessage} />;
  }

  return (
    <>
      <AdminListCount total={list.total} t={t} />
      {children}
      <AdminListPaginationBar
        links={list.links}
        busy={list.loading}
        onNavigate={list.followLink}
        perPage={list.perPage}
        onPerPageChange={list.onPerPageChange}
        t={t}
        perPageId={perPageId}
      />
    </>
  );
}
