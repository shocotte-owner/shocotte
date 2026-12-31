import { AdminSortableTh } from '@/components/admin/AdminSortableTh';
import {
  AdminDesktopOnly,
  AdminIconActionButton,
  AdminIconActionLink,
  AdminListCard,
  AdminMobileList,
  AdminTable,
  AdminTableBody,
  AdminTableHead,
  AdminTableTd,
  AdminTableTh,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { UserRow } from '@/hooks/useUsersPageState';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { adminUserRoleLabel } from '@/lib/adminI18nHelpers';
import { adminDetailHrefWithListBack } from '@/lib/adminListBackNav';
import type { AdminListSortProps } from '@/lib/listSort';
import { userDisplayName } from '@/lib/userDisplayName';

/** 削除済みユーザーか */
export function isUserDeleted(u: UserRow): boolean {
  return u.deletedAt != null && u.deletedAt !== '';
}

/** 一覧行の補助表示 */
function userRowMeta(
  u: UserRow,
  t: AdminTranslateFn,
  showVerified?: boolean,
): string {
  const role = adminUserRoleLabel(t, u);
  const verified = showVerified
    ? ` · ${u.emailVerifiedAt ? t('ui.common.verified') : t('ui.common.unverified')}`
    : '';
  const withdrawn = isUserDeleted(u) ? ` · ${t('ui.common.withdrawn')}` : '';

  return `${role}${verified}${withdrawn}`;
}

/** ユーザー行の詳細・編集・削除 */
function UserRowActions({
  user,
  editHref,
  onRemove,
  onViewDetail,
}: {
  user: UserRow;
  editHref: string;
  onRemove: (id: number, label?: string) => void;
  onViewDetail?: (user: UserRow) => void;
}) {
  const deleted = isUserDeleted(user);

  return (
    <div className='flex flex-wrap items-center gap-2'>
      {onViewDetail ? (
        <AdminIconActionButton
          action='detail'
          onClick={() => onViewDetail(user)}
        />
      ) : null}
      {deleted ? (
        <AdminIconActionButton action='edit' disabled />
      ) : (
        <AdminIconActionLink action='edit' href={editHref} />
      )}
      {user.isSuperuser !== true ? (
        <AdminIconActionButton
          action='delete'
          disabled={deleted}
          onClick={() =>
            onRemove(user.id, userDisplayName(user.name, user.email))
          }
        />
      ) : null}
    </div>
  );
}

/** ユーザー一覧デスクトップテーブル */
function UserDesktopTable({
  rows,
  listHref,
  onRemove,
  onViewDetail,
  showVerified,
  sort,
  dir,
  onSort,
}: {
  rows: UserRow[];
  listHref: string;
  onRemove: (id: number, label?: string) => void;
  onViewDetail?: (user: UserRow) => void;
  showVerified?: boolean;
} & AdminListSortProps) {
  const { t } = useAdminI18n();

  return (
    <AdminDesktopOnly>
      <AdminTable>
        <AdminTableHead>
          <tr>
            <AdminTableTh>{t('ui.users.memberId')}</AdminTableTh>
            <AdminSortableTh
              sortKey='name'
              activeSort={sort}
              activeDir={dir}
              onSort={onSort}
            >
              {t('ui.common.name')}
            </AdminSortableTh>
            <AdminSortableTh
              sortKey='email'
              activeSort={sort}
              activeDir={dir}
              onSort={onSort}
            >
              {t('ui.common.mail')}
            </AdminSortableTh>
            <AdminSortableTh
              sortKey='role'
              activeSort={sort}
              activeDir={dir}
              onSort={onSort}
            >
              {t('ui.common.role')}
            </AdminSortableTh>
            {showVerified && (
              <AdminSortableTh
                sortKey='emailVerifiedAt'
                activeSort={sort}
                activeDir={dir}
                onSort={onSort}
              >
                {t('ui.common.verification')}
              </AdminSortableTh>
            )}
            <AdminTableTh>{t('ui.common.operation')}</AdminTableTh>
          </tr>
        </AdminTableHead>
        <AdminTableBody>
          {rows.map((u) => {
            const editHref = adminDetailHrefWithListBack(
              `/admin/users/${u.id}`,
              listHref,
            );

            return (
              <tr
                key={u.id}
                className={isUserDeleted(u) ? 'opacity-60' : undefined}
              >
                <AdminTableTd className='tabular-nums text-slate-700'>
                  {u.id}
                </AdminTableTd>
                <AdminTableTd>{userDisplayName(u.name, u.email)}</AdminTableTd>
                <AdminTableTd>{u.email}</AdminTableTd>
                <AdminTableTd>{adminUserRoleLabel(t, u)}</AdminTableTd>
                {showVerified && (
                  <AdminTableTd>
                    {u.emailVerifiedAt
                      ? t('ui.common.verifiedShort')
                      : t('ui.common.unverifiedShort')}
                  </AdminTableTd>
                )}
                <AdminTableTd>
                  <UserRowActions
                    user={u}
                    editHref={editHref}
                    onRemove={onRemove}
                    onViewDetail={onViewDetail}
                  />
                </AdminTableTd>
              </tr>
            );
          })}
        </AdminTableBody>
      </AdminTable>
    </AdminDesktopOnly>
  );
}

/** ユーザー一覧テーブル（モバイル・デスクトップ） */
export function UserTable({
  rows,
  listHref,
  onRemove,
  onViewDetail,
  showVerified,
  sort,
  dir,
  onSort,
}: {
  rows: UserRow[];
  listHref: string;
  onRemove: (id: number, label?: string) => void;
  onViewDetail?: (user: UserRow) => void;
  showVerified?: boolean;
} & AdminListSortProps) {
  const { t } = useAdminI18n();

  return (
    <>
      <AdminMobileList>
        {rows.map((u) => {
          const editHref = adminDetailHrefWithListBack(
            `/admin/users/${u.id}`,
            listHref,
          );

          return (
            <AdminListCard
              key={u.id}
              title={
                <span className='text-base font-semibold text-slate-900'>
                  {userDisplayName(u.name, u.email)}
                </span>
              }
              subtitle={`${t('ui.users.memberId')}: ${u.id} · ${u.email}`}
              meta={userRowMeta(u, t, showVerified)}
              actions={
                <UserRowActions
                  user={u}
                  editHref={editHref}
                  onRemove={onRemove}
                  onViewDetail={onViewDetail}
                />
              }
            />
          );
        })}
      </AdminMobileList>

      <UserDesktopTable
        rows={rows}
        listHref={listHref}
        onRemove={onRemove}
        onViewDetail={onViewDetail}
        showVerified={showVerified}
        sort={sort}
        dir={dir}
        onSort={onSort}
      />
    </>
  );
}
