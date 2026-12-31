'use client';

import { useAdminAbilities } from '@/components/admin/AdminAbilitiesProvider';
import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminLink } from '@/components/admin/AdminLink';
import { DashboardRecentSection } from '@/components/admin/DashboardRecentSection';
import {
  AdminLoading,
  AdminPageSection,
  AdminStatCard,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { apiGet } from '@/lib/browserClient';
import { type DashboardRecentRow } from '@/lib/dashboardRecentContent';
import { DashboardRecentOrdersSection } from '@/modules/ec/DashboardRecentOrdersSection';
import { useDashboardRecentOrders } from '@/modules/ec/useDashboardRecentOrders';
import { useEffect, useState } from 'react';

/** ダッシュボード API レスポンス */
interface DashboardData {
  recentContent: DashboardRecentRow[];
  memberCount: number | null;
  unreadSubmissions: number | null;
  sessionLoginAt: string | null;
}

/** 管理ダッシュボード */
export default function DashboardPage() {
  const { t, formatDateTime } = useAdminI18n();
  const abilities = useAdminAbilities();
  const recentOrders = useDashboardRecentOrders(abilities);
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiGet<DashboardData>('/admin/dashboard')
      .then(setData)
      .catch((err) => {
        setError(getApiErrorState(err, t).banner);
      });
  }, [t]);

  if (error) {
    return <AdminAlertBanner tone='error' message={error} />;
  }

  if (!data) {
    return <AdminLoading label={t('ui.common.loading')} />;
  }

  return (
    <AdminPageSection>
      {data.unreadSubmissions !== null && data.unreadSubmissions > 0 && (
        <div className='mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900'>
          <p>
            {t('ui.dashboard.unreadNotice', { count: data.unreadSubmissions })}
          </p>
          <AdminLink
            href='/admin/form-submissions'
            className='mt-2 inline-block font-medium underline hover:no-underline'
          >
            {t('ui.dashboard.unreadNoticeLink')}
          </AdminLink>
        </div>
      )}

      <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
        <AdminStatCard
          label={t('ui.dashboard.sessionLoginAt')}
          value={
            data.sessionLoginAt
              ? formatDateTime(data.sessionLoginAt)
              : t('ui.common.dash')
          }
          hint={t('ui.dashboard.sessionLoginAtHint')}
        />
        {data.memberCount !== null && (
          <AdminStatCard
            label={t('ui.dashboard.memberCount')}
            value={data.memberCount}
            hint={t('ui.dashboard.memberCountHint')}
          />
        )}
        {data.unreadSubmissions !== null && (
          <AdminStatCard
            label={t('ui.dashboard.unreadSubmissions')}
            value={data.unreadSubmissions}
            hint={t('ui.dashboard.unreadSubmissionsHint')}
          />
        )}
      </div>

      {data.recentContent.length > 0 && (
        <div className='mt-6'>
          <h3 className='font-semibold'>{t('ui.dashboard.recentUpdates')}</h3>
          <DashboardRecentSection rows={data.recentContent} />
        </div>
      )}

      <DashboardRecentOrdersSection state={recentOrders} />
    </AdminPageSection>
  );
}
