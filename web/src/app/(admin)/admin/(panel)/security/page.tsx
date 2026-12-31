'use client';

import {
  AdminSecurityConfirmation,
  AdminSecurityOverview,
} from '@/components/admin/AdminSecurityPanel';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useAdminSecurity } from '@/hooks/useAdminSecurity';

/** 管理利用者本人の二段階認証とリカバリーコード */
export default function AdminSecurityPage() {
  const { t } = useAdminI18n();
  const flow = useAdminSecurity();
  return (
    <div className='space-y-6'>
      {flow.state === null && !flow.error && (
        <p role='status'>{t('ui.common.loading')}</p>
      )}
      {flow.completed && (
        <p role='status' className='text-sm text-emerald-800'>
          {t('ui.security.completed')}
        </p>
      )}
      <AdminSecurityOverview flow={flow} />
      <AdminSecurityConfirmation flow={flow} />
    </div>
  );
}
