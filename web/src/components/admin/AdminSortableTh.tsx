import { AdminTableTh } from '@/components/admin/ui';
import { toggleListSort, type AdminListSortProps } from '@/lib/listSort';
import type { ReactNode } from 'react';

/** クリックで sort/dir をトグルするテーブルヘッダー */
export function AdminSortableTh({
  sortKey,
  activeSort,
  activeDir,
  onSort,
  children,
  className = '',
  disabled = false,
}: {
  sortKey: string;
  activeSort: AdminListSortProps['sort'];
  activeDir: AdminListSortProps['dir'];
  onSort: AdminListSortProps['onSort'];
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  const isActive = activeSort === sortKey;
  const ariaSort = isActive
    ? activeDir === 'asc'
      ? 'ascending'
      : 'descending'
    : 'none';

  return (
    <AdminTableTh className={className} ariaSort={ariaSort}>
      <button
        type='button'
        className='inline-flex items-center gap-1 enabled:cursor-pointer enabled:hover:text-indigo-600 disabled:cursor-default'
        disabled={disabled}
        onClick={() => onSort(toggleListSort(activeSort, activeDir, sortKey))}
      >
        {children}
        {isActive && (activeDir === 'asc' ? ' ↑' : ' ↓')}
      </button>
    </AdminTableTh>
  );
}
