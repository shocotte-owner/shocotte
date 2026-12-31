'use client';

import { LocalizedPublicLink } from '@/components/site/LocalizedPublicLink';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { adminHref, fetchAdminBasePath } from '@/lib/adminPath';
import Link from 'next/link';
import { useEffect, useState } from 'react';

/** 管理セッション中に会員認証ページへ来たときの案内 */
export function MemberBackendSessionNotice() {
  const { t } = usePublicI18n();
  const [dashboardHref, setDashboardHref] = useState('/admin/dashboard');

  useEffect(() => {
    void fetchAdminBasePath().then((base) => {
      setDashboardHref(adminHref('/admin/dashboard', base));
    });
  }, []);

  return (
    <div className='mx-auto max-w-sm space-y-4 px-4 py-16 text-center'>
      <h1 className='text-xl font-bold'>
        {t('ui.member.backendSessionBlocked.title')}
      </h1>
      <p className='text-sm text-muted'>
        {t('ui.member.backendSessionBlocked.description')}
      </p>
      <p className='text-sm'>
        <Link href={dashboardHref} className='text-accent hover:underline'>
          {t('ui.member.backendSessionBlocked.toAdmin')}
        </Link>
        <span className='mx-2 text-muted'>|</span>
        <LocalizedPublicLink href='/' className='text-accent hover:underline'>
          {t('ui.member.backendSessionBlocked.toPublicTop')}
        </LocalizedPublicLink>
      </p>
    </div>
  );
}
