'use client';

import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminListDeleteDialog } from '@/components/admin/AdminListDeleteDialog';
import { AdminPaginatedListSection } from '@/components/admin/AdminPaginatedListSection';
import { AdminUserListFilters } from '@/components/admin/AdminUserListFilters';
import { MemberDetailModal } from '@/components/admin/MemberDetailModal';
import { UserTable } from '@/components/admin/UserTable';
import { UsersSubNav } from '@/components/admin/UsersSubNav';
import { AdminPageSection } from '@/components/admin/ui';
import { useUsersListPage } from '@/hooks/useUsersListPage';
import type { UserRow } from '@/hooks/useUsersPageState';
import { useCallback, useState } from 'react';

/** 会員一覧ページ */
export default function AdminUsersCustomersPage() {
  const { t, list, filters, sort, includeDeleted, setIncludeDeleted } =
    useUsersListPage('/admin/users/customers');
  const [detailUser, setDetailUser] = useState<UserRow | null>(null);

  /** 詳細モーダルを閉じる */
  const closeDetail = useCallback(() => {
    setDetailUser(null);
  }, []);

  return (
    <div className='space-y-6'>
      <UsersSubNav />
      <AdminPageSection>
        {list.error && <AdminAlertBanner tone='error' message={list.error} />}

        <div className='flex flex-wrap items-center justify-between gap-3'>
          <AdminUserListFilters {...filters} listSort={sort} />
          <label className='flex items-center gap-2 text-sm text-slate-600'>
            <input
              type='checkbox'
              checked={includeDeleted}
              onChange={(e) => setIncludeDeleted(e.target.checked)}
            />
            {t('ui.users.includeDeleted')}
          </label>
        </div>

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
          perPageId='users-customers-per-page'
        >
          <UserTable
            rows={list.rows}
            listHref={list.listHref}
            onRemove={list.remove}
            onViewDetail={setDetailUser}
            showVerified
            {...sort}
          />
        </AdminPaginatedListSection>

        <AdminListDeleteDialog
          open={list.confirmOpen}
          title={t('ui.confirm.deleteUser.title')}
          message={list.deleteConfirmMessage}
          busy={list.confirmBusy}
          onConfirm={() => void list.confirmDelete()}
          onCancel={list.cancelDelete}
        />

        <MemberDetailModal
          user={detailUser}
          open={detailUser !== null}
          onClose={closeDetail}
          onVerified={() => void list.reload()}
        />
      </AdminPageSection>
    </div>
  );
}
