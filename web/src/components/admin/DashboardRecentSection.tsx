import { AdminLink } from '@/components/admin/AdminLink';
import {
  AdminDesktopOnly,
  AdminEmpty,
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
import {
  dashboardRecentEditPath,
  dashboardRecentTypeLabel,
  type DashboardRecentRow,
} from '@/lib/dashboardRecentContent';

/** ダッシュボードの最近の更新一覧 */
export function DashboardRecentSection({
  rows,
}: {
  rows: DashboardRecentRow[];
}) {
  const { t } = useAdminI18n();

  if (rows.length === 0) {
    return (
      <div className='mt-4'>
        <AdminEmpty message={t('ui.dashboard.noRecentContent')} />
      </div>
    );
  }

  return (
    <>
      <AdminMobileList>
        {rows.map((c) => (
          <AdminListCard
            key={`${c.type}-${c.id}`}
            title={
              <AdminLink
                href={dashboardRecentEditPath(c)}
                className='text-base font-semibold text-slate-900 hover:underline'
              >
                {c.title}
              </AdminLink>
            }
            meta={`${dashboardRecentTypeLabel(t, c.type)} · ${c.slug}`}
          />
        ))}
      </AdminMobileList>

      <AdminDesktopOnly>
        <AdminTable className='mt-4'>
          <AdminTableHead>
            <tr>
              <AdminTableTh>{t('ui.common.title')}</AdminTableTh>
              <AdminTableTh>{t('ui.common.type')}</AdminTableTh>
              <AdminTableTh>{t('ui.common.slug')}</AdminTableTh>
              <AdminTableTh>{t('ui.common.operation')}</AdminTableTh>
            </tr>
          </AdminTableHead>
          <AdminTableBody>
            {rows.map((c) => (
              <tr key={`${c.type}-${c.id}`}>
                <AdminTableTd>
                  <AdminLink
                    href={dashboardRecentEditPath(c)}
                    className='font-medium text-slate-900 hover:underline'
                  >
                    {c.title}
                  </AdminLink>
                </AdminTableTd>
                <AdminTableTd>
                  {dashboardRecentTypeLabel(t, c.type)}
                </AdminTableTd>
                <AdminTableTd className='text-slate-500'>{c.slug}</AdminTableTd>
                <AdminTableTd>
                  <AdminIconActionLink
                    action='edit'
                    href={dashboardRecentEditPath(c)}
                  />
                </AdminTableTd>
              </tr>
            ))}
          </AdminTableBody>
        </AdminTable>
      </AdminDesktopOnly>
    </>
  );
}
