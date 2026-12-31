'use client';

import { AdminFormAlerts } from '@/components/admin/AdminFormAlerts';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { adminHref, fetchAdminBasePath } from '@/lib/adminPath';
import {
  adminLogin,
  fetchAdminLoginChallenge,
  isAdminLoginChallenge,
  logout,
  type AdminLoginChallenge,
} from '@/lib/browserClient';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import { formAlertBanner } from '@/lib/formAlertBanner';
import { resolveSafeOAuthAuthorizeReturnPath } from '@/lib/resolveSafeOAuthAuthorizeReturnPath';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import { AdminLoginChallengePanel } from './AdminLoginChallengePanel';
import { AdminLoginCredentialFields } from './AdminLoginCredentialFields';
import { AdminButton, AdminPageSection } from './ui';

/** 会員セッション中の管理 login ブロック UI */
function AdminLoginMemberBlocked({ memberName }: { memberName?: string }) {
  const { t } = useAdminI18n();
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  /** 会員セッションを終了する */
  async function handleMemberLogout() {
    setLogoutBusy(true);
    try {
      await logout();
      window.location.reload();
    } catch (err) {
      setBanner(
        err instanceof Error ? err.message : t('ui.errors.logoutFailed'),
      );
      setLogoutBusy(false);
    }
  }

  return (
    <div className='space-y-4'>
      <AdminFormAlerts
        banner={t('ui.auth.memberBlocked', {
          name: memberName ?? t('ui.auth.memberNameFallback'),
        })}
        tone='info'
      />
      {banner && <AdminFormAlerts banner={banner} />}
      <AdminButton
        type='button'
        className='w-full'
        disabled={logoutBusy}
        onClick={() => void handleMemberLogout()}
      >
        {logoutBusy ? t('ui.auth.memberLoggingOut') : t('ui.auth.memberLogout')}
      </AdminButton>
      <p className='text-center text-sm text-slate-500'>
        <Link href='/' className='text-slate-700 hover:underline'>
          {t('ui.common.goToPublicSite')}
        </Link>
      </p>
    </div>
  );
}

/**
 * ログイン成功後の遷移先を決める
 *
 * @param preferred OAuth 戻りパス候補
 */
async function resolveAdminLoginSuccessHref(
  preferred: string | null | undefined,
): Promise<string> {
  const oauthReturn = resolveSafeOAuthAuthorizeReturnPath(preferred);
  if (oauthReturn !== '/') {
    return oauthReturn;
  }

  return adminHref('/admin/dashboard', await fetchAdminBasePath());
}

/**
 * consume API の JSON から returnPath を取る
 *
 * @param body fetch JSON
 */
function returnPathFromConsumeBody(body: unknown): string | null {
  if (
    typeof body === 'object' &&
    body !== null &&
    'returnPath' in body &&
    typeof body.returnPath === 'string'
  ) {
    return body.returnPath;
  }

  return null;
}

/**
 * 短命入口の ticket を消費し、戻る URL を返す
 *
 * 失敗時は null
 *
 * @param ticket 入口 ticket
 * @param fallbackPath consume 応答にパスが無いときの候補
 */
async function consumeOAuthSessionEntry(
  ticket: string,
  fallbackPath: string | undefined,
): Promise<string | null> {
  const consumed = await fetch(
    `/oauth/session-entry/${encodeURIComponent(ticket)}/consume`,
    { method: 'POST', credentials: 'same-origin' },
  );
  if (!consumed.ok) {
    return null;
  }

  const fromApi = returnPathFromConsumeBody(await consumed.json());
  return resolveAdminLoginSuccessHref(fromApi ?? fallbackPath);
}

/**
 * 通常ログイン後の戻り先候補
 *
 * @param oauthReturnPath 画面に渡された戻りパス
 */
function preferredAdminLoginReturn(
  oauthReturnPath: string | undefined,
): string | null {
  if (oauthReturnPath !== undefined && oauthReturnPath !== '') {
    return oauthReturnPath;
  }

  return new URLSearchParams(window.location.search).get('redirect');
}

/** 再読込後も、同じブラウザーの未完了要求を戻す */
function useStoredAdminLoginChallenge(): [
  AdminLoginChallenge | null,
  (next: AdminLoginChallenge | null) => void,
] {
  const [challenge, setChallenge] = useState<AdminLoginChallenge | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchAdminLoginChallenge()
      .then((found) => {
        if (!cancelled && found !== null) {
          setChallenge(found);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, []);

  return [challenge, setChallenge];
}

/** 追加認証まで終わったあとの遷移 */
async function continueAfterAdminLogin(
  oauthEntryTicket: string | undefined,
  oauthReturnPath: string | undefined,
  failureMessage: string,
): Promise<void> {
  if (oauthEntryTicket !== undefined && oauthEntryTicket !== '') {
    const nextHref = await consumeOAuthSessionEntry(
      oauthEntryTicket,
      oauthReturnPath,
    );
    if (nextHref === null) {
      throw new Error(failureMessage);
    }
    window.location.assign(nextHref);
    return;
  }
  const redirectParam = preferredAdminLoginReturn(oauthReturnPath);
  window.location.assign(await resolveAdminLoginSuccessHref(redirectParam));
}

/** 管理 login フォーム本体 */
function AdminLoginCredentialsForm({
  oauthReturnPath,
  oauthEntryTicket,
}: {
  oauthReturnPath?: string;
  oauthEntryTicket?: string;
}) {
  const { t } = useAdminI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useStoredAdminLoginChallenge();

  /** 管理画面ログインを実行する */
  async function submit(e: React.SubmitEvent) {
    e.preventDefault();
    setBanner(null);
    setFieldErrors({});
    setBusy(true);
    try {
      const result = await adminLogin(email, password, remember);
      if (isAdminLoginChallenge(result)) {
        setChallenge(result);
        return;
      }
      await continueAfterAdminLogin(
        oauthEntryTicket,
        oauthReturnPath,
        t('ui.auth.oauthRestart'),
      );
    } catch (err) {
      const parsed = getApiErrorState(err, t);
      setBanner(parsed.banner);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  if (challenge !== null) {
    return (
      <AdminLoginChallengePanel
        challenge={challenge}
        onChallenge={setChallenge}
        onAuthenticated={() =>
          continueAfterAdminLogin(
            oauthEntryTicket,
            oauthReturnPath,
            t('ui.auth.oauthRestart'),
          )
        }
        onCancel={() => setChallenge(null)}
      />
    );
  }

  return (
    <AdminLoginCredentialFields
      email={email}
      password={password}
      remember={remember}
      busy={busy}
      banner={formAlertBanner(banner, fieldErrors)}
      fieldErrors={fieldErrors}
      onEmail={(value) => {
        setEmail(value);
        clearFormFieldError(setFieldErrors, setBanner, 'email');
      }}
      onPassword={(value) => {
        setPassword(value);
        clearFormFieldError(setFieldErrors, setBanner, 'password');
      }}
      onRemember={setRemember}
      onSubmit={(event) => void submit(event)}
    />
  );
}

/** 管理画面ログインフォーム */
export function AdminLoginForm({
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
  const { t } = useAdminI18n();

  return (
    <div className='flex min-h-screen items-center justify-center bg-slate-100 p-4 text-slate-900'>
      <div className='w-full max-w-md'>
        <AdminPageSection
          title={t('ui.auth.loginTitle')}
          description={t('ui.auth.loginDescription')}
        >
          {memberSessionActive ? (
            <AdminLoginMemberBlocked memberName={memberName} />
          ) : (
            <AdminLoginCredentialsForm
              oauthReturnPath={oauthReturnPath}
              oauthEntryTicket={oauthEntryTicket}
            />
          )}
        </AdminPageSection>
      </div>
    </div>
  );
}
