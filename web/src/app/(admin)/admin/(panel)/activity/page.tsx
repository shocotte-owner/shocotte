'use client';

import { AdminActivityListFilters } from '@/components/admin/AdminActivityListFilters';
import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminPaginatedListSection } from '@/components/admin/AdminPaginatedListSection';
import { AdminSortableTh } from '@/components/admin/AdminSortableTh';
import {
  AdminButton,
  AdminDesktopOnly,
  AdminListCard,
  AdminMobileList,
  AdminPageSection,
  AdminTable,
  AdminTableBody,
  AdminTableHead,
  AdminTableTd,
  AdminTableTh,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { usePaginatedList } from '@/hooks/usePaginatedList';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { translateActivityAction } from '@/lib/adminI18nHelpers';
import type { AdminListSortProps } from '@/lib/listSort';
import { useMemo, useState } from 'react';

/** 操作履歴一覧行 */
interface ActivityRow {
  id: number;
  action: string;
  subjectType: string | null;
  subjectId: number | null;
  createdAt: string;
  context: Record<string, unknown> | null;
  user: { id: number; name: string } | null;
}

/** context に表示可能な項目があるか */
function hasActivityContext(
  context: Record<string, unknown> | null | undefined,
): boolean {
  return (
    context !== null && context !== undefined && Object.keys(context).length > 0
  );
}

/** context 値を表示用文字列に変換 */
function formatActivityContextValue(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map((item) => String(item)).join(', ');
  }
  if (value !== null && typeof value === 'object') {
    return JSON.stringify(value);
  }
  return String(value);
}

/** 操作履歴 context の詳細表示 */
function ActivityContextDetail({
  context,
  t,
}: {
  context: Record<string, unknown>;
  t: AdminTranslateFn;
}) {
  const entries = Object.entries(context);

  return (
    <div className='space-y-1 text-xs text-slate-700'>
      <p className='font-semibold text-slate-600'>
        {t('ui.activity.detailHeading')}
      </p>
      <dl className='space-y-1'>
        {entries.map(([key, value]) => (
          <div key={key} className='flex flex-wrap gap-x-2'>
            <dt className='font-medium text-slate-600'>
              {key === 'ip'
                ? t('ui.activity.detailIp')
                : key === 'keys'
                  ? t('ui.activity.detailKeys')
                  : key}
              :
            </dt>
            <dd>{formatActivityContextValue(value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** 操作履歴デスクトップ行 */
function ActivityDesktopRow({ row }: { row: ActivityRow }) {
  const { t, formatDateTime } = useAdminI18n();
  const [expanded, setExpanded] = useState(false);
  const showDetails = hasActivityContext(row.context);

  return (
    <>
      <tr>
        <AdminTableTd>{formatDateTime(row.createdAt)}</AdminTableTd>
        <AdminTableTd>{row.user?.name ?? t('ui.common.dash')}</AdminTableTd>
        <AdminTableTd>{translateActivityAction(t, row.action)}</AdminTableTd>
        <AdminTableTd>
          {row.subjectType
            ? `${row.subjectType} #${row.subjectId ?? t('ui.common.dash')}`
            : t('ui.common.dash')}
        </AdminTableTd>
        <AdminTableTd>
          {showDetails ? (
            <AdminButton
              variant='secondary'
              className='px-3 py-1.5'
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
            >
              {expanded
                ? t('ui.activity.hideDetails')
                : t('ui.activity.showDetails')}
            </AdminButton>
          ) : (
            t('ui.common.dash')
          )}
        </AdminTableTd>
      </tr>
      {expanded && row.context ? (
        <tr>
          <AdminTableTd colSpan={5} className='bg-slate-50'>
            <ActivityContextDetail context={row.context} t={t} />
          </AdminTableTd>
        </tr>
      ) : null}
    </>
  );
}

/** 操作履歴デスクトップテーブル */
function ActivityDesktopTable({
  rows,
  sort,
  dir,
  onSort,
}: {
  rows: ActivityRow[];
} & AdminListSortProps) {
  const { t } = useAdminI18n();

  return (
    <AdminDesktopOnly>
      <AdminTable>
        <AdminTableHead>
          <tr>
            <AdminSortableTh
              sortKey='createdAt'
              activeSort={sort}
              activeDir={dir}
              onSort={onSort}
            >
              {t('ui.common.dateTime')}
            </AdminSortableTh>
            <AdminSortableTh
              sortKey='causer'
              activeSort={sort}
              activeDir={dir}
              onSort={onSort}
            >
              {t('ui.common.user')}
            </AdminSortableTh>
            <AdminSortableTh
              sortKey='description'
              activeSort={sort}
              activeDir={dir}
              onSort={onSort}
            >
              {t('ui.common.operation')}
            </AdminSortableTh>
            <AdminTableTh>{t('ui.common.target')}</AdminTableTh>
            <AdminTableTh>{t('ui.common.details')}</AdminTableTh>
          </tr>
        </AdminTableHead>
        <AdminTableBody>
          {rows.map((r) => (
            <ActivityDesktopRow key={r.id} row={r} />
          ))}
        </AdminTableBody>
      </AdminTable>
    </AdminDesktopOnly>
  );
}

/** 操作履歴モバイルカード */
function ActivityMobileCard({ row }: { row: ActivityRow }) {
  const { t, formatDateTime } = useAdminI18n();
  const [expanded, setExpanded] = useState(false);
  const showDetails = hasActivityContext(row.context);

  return (
    <div>
      <AdminListCard
        title={
          <span className='text-base font-semibold text-slate-900'>
            {translateActivityAction(t, row.action)}
          </span>
        }
        subtitle={row.user?.name ?? t('ui.common.system')}
        meta={`${formatDateTime(row.createdAt)}${
          row.subjectType
            ? ` · ${row.subjectType} #${row.subjectId ?? t('ui.common.dash')}`
            : ''
        }`}
        actions={
          showDetails ? (
            <AdminButton
              variant='secondary'
              className='col-span-2 w-full'
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
            >
              {expanded
                ? t('ui.activity.hideDetails')
                : t('ui.activity.showDetails')}
            </AdminButton>
          ) : undefined
        }
      />
      {expanded && row.context ? (
        <div className='mt-2 rounded-xl border border-slate-300 bg-slate-50 p-4'>
          <ActivityContextDetail context={row.context} t={t} />
        </div>
      ) : null}
    </div>
  );
}

/** 管理画面の操作履歴一覧 */
export default function AdminActivityPage() {
  const { t } = useAdminI18n();
  const [filterDescription, setFilterDescription] = useState('');
  const [filterCauser, setFilterCauser] = useState('');
  const [sort, setSort] = useState('createdAt');
  const [dir, setDir] = useState('asc');

  const listQuery = useMemo(
    () => ({
      description: filterDescription || undefined,
      causer: filterCauser || undefined,
      sort: sort || undefined,
      dir: dir || undefined,
    }),
    [filterDescription, filterCauser, sort, dir],
  );

  const list = usePaginatedList<ActivityRow>({
    path: '/admin/activity',
    query: listQuery,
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

  return (
    <AdminPageSection>
      {list.error && <AdminAlertBanner tone='error' message={list.error} />}

      <AdminActivityListFilters
        description={filterDescription}
        causer={filterCauser}
        listSort={sortProps}
        onChange={({ description, causer }) => {
          setFilterDescription(description);
          setFilterCauser(causer);
        }}
      />

      <AdminPaginatedListSection
        list={{
          rows: list.rows,
          total: list.total,
          loading: list.loading,
          emptyMessage: t('ui.activity.empty'),
          links: list.links,
          followLink: list.followLink,
          perPage: list.perPage,
          onPerPageChange: list.setPerPage,
        }}
        t={t}
      >
        <AdminMobileList>
          {list.rows.map((r) => (
            <ActivityMobileCard key={r.id} row={r} />
          ))}
        </AdminMobileList>

        <ActivityDesktopTable rows={list.rows} {...sortProps} />
      </AdminPaginatedListSection>
    </AdminPageSection>
  );
}
