import { AdminListPaginationBar } from '@/components/admin/AdminListPaginationBar';
import {
  AdminEmpty,
  AdminInput,
  AdminLabel,
  AdminListCount,
  AdminLoading,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { usePaginatedList } from '@/hooks/usePaginatedList';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { useState } from 'react';

/** 管理向け会員ログイン履歴 1 件 */
type AdminMemberLoginHistoryEvent = {
  id: number;
  loggedInAt: string;
  clientSummary: string;
  connectionSummary: string;
};

/** ログイン履歴テーブル */
function MemberLoginHistoryTable({
  events,
  t,
  formatDateTime,
}: {
  events: AdminMemberLoginHistoryEvent[];
  t: AdminTranslateFn;
  formatDateTime: (iso: string) => string;
}) {
  return (
    <div className='overflow-x-auto'>
      <table className='w-full min-w-[20rem] text-left text-sm'>
        <thead>
          <tr className='border-b border-slate-200 text-slate-500'>
            <th className='py-2 pr-3 font-medium'>
              {t('ui.users.loginHistoryWhen')}
            </th>
            <th className='py-2 pr-3 font-medium'>
              {t('ui.users.loginHistoryClient')}
            </th>
            <th className='py-2 font-medium'>
              {t('ui.users.loginHistoryConnection')}
            </th>
          </tr>
        </thead>
        <tbody>
          {events.map((row) => (
            <tr key={row.id} className='border-b border-slate-100'>
              <td className='whitespace-nowrap py-2 pr-3 text-slate-900'>
                {formatDateTime(row.loggedInAt)}
              </td>
              <td className='py-2 pr-3 text-slate-700'>
                {row.clientSummary || t('ui.common.dash')}
              </td>
              <td className='py-2 font-mono text-xs text-slate-700'>
                {row.connectionSummary || t('ui.common.dash')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 履歴の単純検索 */
function MemberLoginHistoryFilters({
  q,
  onChange,
  t,
}: {
  q: string;
  onChange: (q: string) => void;
  t: AdminTranslateFn;
}) {
  return (
    <div>
      <AdminLabel htmlFor='member-login-history-q'>
        {t('ui.users.loginHistoryFilter')}
      </AdminLabel>
      <AdminInput
        id='member-login-history-q'
        type='search'
        value={q}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t('ui.users.loginHistoryFilterPlaceholder')}
        className='mt-1'
      />
    </div>
  );
}

/** 履歴リスト本体（件数・テーブル・ページネーション） */
function MemberLoginHistoryResults({
  userId,
  list,
  t,
  formatDateTime,
}: {
  userId: number;
  list: {
    rows: AdminMemberLoginHistoryEvent[];
    total: number;
    loading: boolean;
    error: string | null;
    links: Parameters<typeof AdminListPaginationBar>[0]['links'];
    followLink: (url: string | null) => void;
    perPage: Parameters<typeof AdminListPaginationBar>[0]['perPage'];
    setPerPage: Parameters<typeof AdminListPaginationBar>[0]['onPerPageChange'];
  };
  t: AdminTranslateFn;
  formatDateTime: (iso: string) => string;
}) {
  if (list.loading && list.rows.length === 0) {
    return <AdminLoading label={t('ui.common.loading')} />;
  }

  if (list.error) {
    return (
      <p className='text-sm text-red-600'>
        {list.error || t('ui.users.loginHistoryLoadFailed')}
      </p>
    );
  }

  if (list.rows.length === 0 && list.total === 0) {
    return <AdminEmpty message={t('ui.users.loginHistoryEmpty')} />;
  }

  return (
    <>
      <AdminListCount total={list.total} t={t} />
      {list.rows.length === 0 ? (
        <AdminEmpty message={t('ui.users.loginHistoryEmpty')} />
      ) : (
        <div className='max-h-56 overflow-y-auto overscroll-contain rounded border border-slate-200'>
          <div className='px-3'>
            <MemberLoginHistoryTable
              events={list.rows}
              t={t}
              formatDateTime={formatDateTime}
            />
          </div>
        </div>
      )}
      <AdminListPaginationBar
        links={list.links}
        busy={list.loading}
        onNavigate={list.followLink}
        perPage={list.perPage}
        onPerPageChange={list.setPerPage}
        t={t}
        perPageId={`member-login-history-${userId}`}
      />
    </>
  );
}

/** ページネーション付きログイン履歴 */
export function MemberLoginHistoryPanel({ userId }: { userId: number }) {
  const { t, formatDateTime } = useAdminI18n();
  const [q, setQ] = useState('');
  const list = usePaginatedList<AdminMemberLoginHistoryEvent>({
    path: `/admin/users/${userId}/login-history`,
    query: {
      q: q || undefined,
    },
  });

  return (
    <div className='space-y-3'>
      <MemberLoginHistoryFilters q={q} onChange={setQ} t={t} />
      <MemberLoginHistoryResults
        userId={userId}
        list={list}
        t={t}
        formatDateTime={formatDateTime}
      />
    </div>
  );
}
