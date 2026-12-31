'use client';

import { AdminPageSection } from '@/components/admin/ui';
import { OAuthMemberBlocked } from '@/components/oauth/OAuthAuthorizeAuth';
import { OAuthConsentPanel } from '@/components/oauth/OAuthConsentPanel';
import { AdminI18nProvider, useAdminI18n } from '@/hooks/useAdminI18n';
import { useEffect, type ReactNode } from 'react';

/** OAuth 同意画面の初期セッション */
export type OAuthAuthorizeSession = {
  memberSessionActive: boolean;
  backendSessionActive: boolean;
  memberName?: string;
};

/**
 * OAuth authorize 画面（同意／会員拒否）
 */
export function OAuthAuthorizePageClient({
  queryString,
  session,
}: {
  queryString: string;
  session: OAuthAuthorizeSession;
}) {
  return (
    <AdminI18nProvider>
      <OAuthAuthorizeDocumentTitle />
      <OAuthAuthorizeBody queryString={queryString} session={session} />
    </AdminI18nProvider>
  );
}

/** document.title を設定 */
function OAuthAuthorizeDocumentTitle() {
  const { t, loading } = useAdminI18n();

  useEffect(() => {
    if (loading) return;
    document.title = `${t('ui.oauth.consentTitle')} | ${t('ui.shell.title')}`;
  }, [t, loading]);

  return null;
}

/** 同意／会員拒否の本体 */
function OAuthAuthorizeBody({
  queryString,
  session,
}: {
  queryString: string;
  session: OAuthAuthorizeSession;
}) {
  if (session.memberSessionActive) {
    return (
      <OAuthShell
        titleKey='ui.oauth.consentTitle'
        descriptionKey='ui.oauth.memberBlockedLead'
      >
        <OAuthMemberBlocked memberName={session.memberName} />
      </OAuthShell>
    );
  }

  return (
    <OAuthShell
      titleKey='ui.oauth.consentTitle'
      descriptionKey='ui.oauth.consentDescription'
    >
      <OAuthConsentPanel queryString={queryString} />
    </OAuthShell>
  );
}

/** 共通シェル */
function OAuthShell({
  titleKey,
  descriptionKey,
  children,
}: {
  titleKey: string;
  descriptionKey: string;
  children: ReactNode;
}) {
  const { t, loading } = useAdminI18n();
  if (loading)
    return <div className='min-h-screen bg-slate-100' aria-busy='true' />;

  return (
    <div className='flex min-h-screen items-center justify-center bg-slate-100 p-4 text-slate-900'>
      <div className='w-full max-w-lg'>
        <AdminPageSection title={t(titleKey)} description={t(descriptionKey)}>
          {children}
        </AdminPageSection>
      </div>
    </div>
  );
}
