import { AdminSortableTh } from '@/components/admin/AdminSortableTh';
import {
  AdminDesktopOnly,
  AdminListCard,
  AdminMobileList,
  AdminPanel,
  AdminTable,
  AdminTableBody,
  AdminTableHead,
  AdminTableTd,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { AdminListSortProps } from '@/lib/listSort';

/** フォーム受信一覧行 */
export interface FormSubmissionRow {
  id: number;
  formSlug: string;
  payload: Record<string, unknown>;
  viewedAt: string | null;
  createdAt: string;
}

/** フォーム受信一覧（モバイルカード / デスクトップテーブル） */
export function FormSubmissionAdminList({
  rows,
  onOpen,
  sort,
  dir,
  onSort,
}: {
  rows: FormSubmissionRow[];
  onOpen: (id: number) => void;
} & AdminListSortProps) {
  const { t, formatDateTime } = useAdminI18n();

  return (
    <>
      <AdminMobileList>
        {rows.map((r) => (
          <button
            key={r.id}
            type='button'
            className='w-full text-left'
            onClick={() => onOpen(r.id)}
          >
            <AdminListCard
              title={
                <span
                  className={`text-base ${r.viewedAt ? 'font-medium' : 'font-bold'} text-slate-900`}
                >
                  {r.formSlug}
                </span>
              }
              meta={formatDateTime(r.createdAt)}
              badge={
                r.viewedAt ? undefined : (
                  <span className='rounded-full bg-slate-900 px-2 py-0.5 text-xs text-white'>
                    {t('ui.status.unread')}
                  </span>
                )
              }
            />
          </button>
        ))}
      </AdminMobileList>

      <AdminDesktopOnly>
        <AdminTable>
          <AdminTableHead>
            <tr>
              <AdminSortableTh
                sortKey='formSlug'
                activeSort={sort}
                activeDir={dir}
                onSort={onSort}
              >
                {t('ui.common.form')}
              </AdminSortableTh>
              <AdminSortableTh
                sortKey='createdAt'
                activeSort={sort}
                activeDir={dir}
                onSort={onSort}
              >
                {t('ui.common.receivedAt')}
              </AdminSortableTh>
              <AdminSortableTh
                sortKey='viewedAt'
                activeSort={sort}
                activeDir={dir}
                onSort={onSort}
              >
                {t('ui.common.state')}
              </AdminSortableTh>
            </tr>
          </AdminTableHead>
          <AdminTableBody>
            {rows.map((r) => (
              <tr
                key={r.id}
                className={`cursor-pointer hover:bg-slate-50 ${
                  r.viewedAt ? '' : 'font-semibold'
                }`}
                onClick={() => onOpen(r.id)}
              >
                <AdminTableTd>{r.formSlug}</AdminTableTd>
                <AdminTableTd>{formatDateTime(r.createdAt)}</AdminTableTd>
                <AdminTableTd>
                  {r.viewedAt ? t('ui.status.read') : t('ui.status.unread')}
                </AdminTableTd>
              </tr>
            ))}
          </AdminTableBody>
        </AdminTable>
      </AdminDesktopOnly>
    </>
  );
}

/** フォーム受信詳細パネル */
export function FormSubmissionDetail({
  detail,
}: {
  detail: FormSubmissionRow;
}) {
  return (
    <AdminPanel title={`${detail.formSlug} #${detail.id}`}>
      <dl className='mt-4 space-y-3 text-sm'>
        {Object.entries(detail.payload).map(([k, v]) => (
          <div key={k}>
            <dt className='text-xs font-semibold text-slate-500'>{k}</dt>
            <dd className='mt-1 break-all text-slate-900'>{String(v)}</dd>
          </div>
        ))}
      </dl>
    </AdminPanel>
  );
}
