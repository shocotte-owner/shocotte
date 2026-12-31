'use client';

import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminListDeleteDialog } from '@/components/admin/AdminListDeleteDialog';
import { AdminPaginatedListSection } from '@/components/admin/AdminPaginatedListSection';
import { AdminUserListFilters } from '@/components/admin/AdminUserListFilters';
import { UserTable } from '@/components/admin/UserTable';
import { UsersSubNav } from '@/components/admin/UsersSubNav';
import { AdminButtonLink, AdminPageSection } from '@/components/admin/ui';
import { useUsersListPage } from '@/hooks/useUsersListPage';

/** 管理ユーザー一覧ページ */
export default function AdminUsersBackendPage() {
  const { t, list, filters, sort } = useUsersListPage('/admin/users/backend');

  return (
    <div className='space-y-6'>
      <UsersSubNav />
      <AdminPageSection
        actions={
          <AdminButtonLink href='/admin/users/new' className='w-full sm:w-auto'>
            {t('ui.users.addUser')}
          </AdminButtonLink>
        }
      >
        {list.error && <AdminAlertBanner tone='error' message={list.error} />}

        <AdminUserListFilters {...filters} listSort={sort} />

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
          perPageId='users-backend-per-page'
        >
          <UserTable
            rows={list.rows}
            listHref={list.listHref}
            onRemove={list.remove}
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
      </AdminPageSection>
    </div>
  );
}
