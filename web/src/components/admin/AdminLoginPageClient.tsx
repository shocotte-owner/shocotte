'use client';

import { AdminI18nProvider, useAdminI18n } from '@/hooks/useAdminI18n';
import { useEffect } from 'react';
import { AdminLoginForm } from './AdminLoginForm';

/** 管理ログイン画面の document.title を設定 */
function AdminLoginDocumentTitle() {
  const { t } = useAdminI18n();

  useEffect(() => {
    document.title = `${t('ui.auth.loginTitle')} | ${t('ui.shell.title')}`;
  }, [t]);

  return null;
}

/** 管理ログイン画面（ゲスト向け i18n 付き） */
export function AdminLoginPageClient({
  memberSessionActive,
  memberName,
  oauthReturnPath,
  oauthEntryTicket,
}: {
  memberSessionActive: boolean;
  memberName?: string;
  oauthReturnPath?: string;
  oauthEntryTicket?: string;
}) {
  return (
    <AdminI18nProvider>
      <AdminLoginDocumentTitle />
      <AdminLoginForm
        memberSessionActive={memberSessionActive}
        memberName={memberName}
        oauthReturnPath={oauthReturnPath}
        oauthEntryTicket={oauthEntryTicket}
      />
    </AdminI18nProvider>
  );
}
