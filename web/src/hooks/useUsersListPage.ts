'use client';

import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useAdminList } from '@/hooks/useAdminList';
import type { UserRow } from '@/hooks/useUsersPageState';
import type { AdminListSortProps } from '@/lib/listSort';
import { useMemo, useState } from 'react';

/** ユーザー一覧の絞込・ソート + useAdminList */
export function useUsersListPage(
  path: '/admin/users/backend' | '/admin/users/customers',
) {
  const { t } = useAdminI18n();
  const [filterQ, setFilterQ] = useState('');
  const [sort, setSort] = useState('id');
  const [dir, setDir] = useState('asc');
  const [includeDeleted, setIncludeDeleted] = useState(false);

  const listQuery = useMemo(
    () => ({
      q: filterQ || undefined,
      sort: sort || undefined,
      dir: dir || undefined,
      ...(path === '/admin/users/customers' && includeDeleted
        ? { includeDeleted: '1' }
        : {}),
    }),
    [filterQ, sort, dir, includeDeleted, path],
  );

  const list = useAdminList<UserRow>({
    path,
    deletePath: '/admin/users',
    query: listQuery,
    emptyMessage: t('ui.lists.noUsers'),
    deleteSuccessMessage: t('ui.flash.userDeleted'),
    deleteConfirmMessage: t('ui.confirm.deleteUser.message'),
  });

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

  /** 絞込 q の変更 */
  function onFilterChange({ q }: { q: string }) {
    setFilterQ(q);
  }

  return {
    t,
    list,
    filters: {
      q: filterQ,
      onChange: onFilterChange,
    },
    sort: sortProps,
    includeDeleted,
    setIncludeDeleted,
  };
}
