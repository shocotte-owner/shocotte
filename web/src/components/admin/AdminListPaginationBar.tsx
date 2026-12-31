import { AdminListPerPageSelect } from '@/components/admin/AdminListPerPageSelect';
import { AdminPagination } from '@/components/admin/ui';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import type { AdminListPerPageOption } from '@/lib/adminListPerPageCookie';
import type { PaginationLink } from '@/lib/types';

/** 管理一覧の表示件数 + ページネーション */
export function AdminListPaginationBar({
  links,
  onNavigate,
  busy,
  perPage,
  onPerPageChange,
  t,
  perPageId,
  showPerPageSelect = true,
}: {
  links: PaginationLink[];
  onNavigate: (url: string | null) => void;
  busy?: boolean;
  perPage: AdminListPerPageOption;
  onPerPageChange: (perPage: AdminListPerPageOption) => void;
  t: AdminTranslateFn;
  perPageId?: string;
  showPerPageSelect?: boolean;
}) {
  const showPagination = links.length > 1;

  if (!showPagination && !showPerPageSelect) {
    return null;
  }

  if (!showPagination) {
    return (
      <div className='mt-4 flex justify-end'>
        <AdminListPerPageSelect
          id={perPageId}
          value={perPage}
          onChange={onPerPageChange}
          t={t}
        />
      </div>
    );
  }

  return (
    <div className='mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3'>
      {showPerPageSelect ? (
        <AdminListPerPageSelect
          id={perPageId}
          value={perPage}
          onChange={onPerPageChange}
          t={t}
        />
      ) : null}
      <div className='flex min-w-0 flex-1 justify-center sm:justify-end'>
        <AdminPagination
          links={links}
          busy={busy}
          onNavigate={onNavigate}
          t={t}
        />
      </div>
    </div>
  );
}
