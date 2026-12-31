'use client';

import {
  AuthFormAlerts,
  AuthFormField,
} from '@/components/auth/AuthFormFields';
import { LocalizedPublicLink } from '@/components/site/LocalizedPublicLink';
import { MemberLegalReconsentPanel } from '@/components/site/MemberLegalReconsentPanel';
import { MemberLoginAvailabilityGate } from '@/components/site/MemberLoginAvailabilityGate';
import { getApiErrorState } from '@/hooks/useAdminList';
import { useMemberReturnPath } from '@/hooks/useMemberReturnPath';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { usePublicSettingsLoad } from '@/hooks/usePublicSettingsLoad';
import { memberLogin } from '@/lib/browserClient';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import { formAlertBanner } from '@/lib/formAlertBanner';
import { formAccentSubmitClass } from '@/lib/formControlClass';
import { localizedSafePublicPath } from '@/lib/localizedSafePublicPath';
import { memberGuestAuthHref } from '@/lib/memberIntendedPath';
import { memberLoginVerifiedFlash } from '@/lib/memberLoginVerifiedFlash';
import {
  loginUserRequiresLegalReconsent,
  mandatedLegalVersionFromUser,
} from '@/lib/memberRegistrationLegalReconsent';
import { isMemberRegistrationAvailable } from '@/lib/siteSettingsShared';
import type {
  AuthUser,
  MemberRegistrationLegalMandatedVersion,
} from '@/lib/types';
import { useSearchParams } from 'next/navigation';
import React, { Suspense, useState } from 'react';

/** ログイン画面のフェーズ */
type LoginPhase = 'credentials' | 'reconsent';

/** 認証情報入力フォーム */
function CredentialsLoginForm({
  email,
  password,
  banner,
  bannerTone,
  fieldErrors,
  busy,
  hideTitle,
  showRegisterLink,
  registerHref,
  onEmailChange,
  onPasswordChange,
  onSubmit,
}: {
  email: string;
  password: string;
  banner: string | null;
  bannerTone: 'success' | 'error';
  fieldErrors: Record<string, string>;
  busy: boolean;
  hideTitle: boolean;
  showRegisterLink: boolean;
  registerHref: string;
  onEmailChange: (v: string) => void;
  onPasswordChange: (v: string) => void;
  onSubmit: (e: React.SubmitEvent) => void;
}) {
  const { t } = usePublicI18n();

  return (
    <form onSubmit={onSubmit} className='mx-auto max-w-sm space-y-4' noValidate>
      {hideTitle ? null : (
        <h1 className='text-xl font-bold'>{t('ui.member.login.title')}</h1>
      )}
      <AuthFormAlerts
        banner={formAlertBanner(banner, fieldErrors)}
        tone={bannerTone}
      />
      <AuthFormField
        id='member-email'
        label={t('ui.common.email')}
        type='email'
        value={email}
        onChange={onEmailChange}
        error={fieldErrors.email}
        autoComplete='username'
        required
        disabled={busy}
      />
      <AuthFormField
        id='member-password'
        label={t('ui.common.password')}
        type='password'
        value={password}
        onChange={onPasswordChange}
        error={fieldErrors.password}
        autoComplete='current-password'
        required
        disabled={busy}
      />
      <button
        type='submit'
        disabled={busy}
        className={`w-full ${formAccentSubmitClass}`}
      >
        {busy ? t('ui.member.login.busy') : t('ui.member.login.action')}
      </button>
      <p className='text-center text-sm'>
        <LocalizedPublicLink
          href='/member/forgot-password'
          className='text-accent hover:underline'
        >
          {t('ui.member.login.forgotPassword')}
        </LocalizedPublicLink>
      </p>
      {showRegisterLink ? (
        <p className='text-center text-sm'>
          <LocalizedPublicLink
            href={registerHref}
            className='text-accent hover:underline'
          >
            {t('ui.member.login.toRegister')}
          </LocalizedPublicLink>
        </p>
      ) : null}
    </form>
  );
}

/** 会員ログインフォーム本体 */
function LoginForm({
  redirectTo,
  registerHref,
  verifiedFlash,
  verifiedTone,
  hideTitle,
}: {
  redirectTo: string;
  registerHref: string;
  verifiedFlash: string | null;
  verifiedTone: 'success' | 'error';
  hideTitle: boolean;
}) {
  const [phase, setPhase] = useState<LoginPhase>('credentials');
  const [mandatedVersion, setMandatedVersion] =
    useState<MemberRegistrationLegalMandatedVersion | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [banner, setBanner] = useState<string | null>(verifiedFlash);
  const [bannerTone, setBannerTone] = useState<'success' | 'error'>(
    verifiedTone,
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const { status: settingsStatus } = usePublicSettingsLoad();
  const showRegisterLink =
    settingsStatus.kind === 'ready' &&
    isMemberRegistrationAvailable(settingsStatus.settings);

  /** ログイン処理を実行する */
  async function submitCredentials(e: React.SubmitEvent) {
    e.preventDefault();
    setBanner(null);
    setFieldErrors({});
    setBusy(true);
    try {
      const payload = await memberLogin(email, password);
      const user = payload.user as AuthUser | null;
      const version = mandatedLegalVersionFromUser(user);
      if (loginUserRequiresLegalReconsent(user) && version !== null) {
        setMandatedVersion(version);
        setPhase('reconsent');
        return;
      }
      window.location.assign(redirectTo);
    } catch (err) {
      const parsed = getApiErrorState(err);
      setBannerTone('error');
      setBanner(parsed.banner);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  if (phase === 'reconsent' && mandatedVersion !== null) {
    return (
      <div className='mx-auto max-w-sm'>
        <MemberLegalReconsentPanel
          version={mandatedVersion}
          onCompleted={() => {
            window.location.assign(redirectTo);
          }}
        />
      </div>
    );
  }

  return (
    <CredentialsLoginForm
      email={email}
      password={password}
      banner={banner}
      bannerTone={bannerTone}
      fieldErrors={fieldErrors}
      busy={busy}
      hideTitle={hideTitle}
      showRegisterLink={showRegisterLink}
      registerHref={registerHref}
      onEmailChange={(v) => {
        setEmail(v);
        clearFormFieldError(setFieldErrors, setBanner, 'email');
      }}
      onPasswordChange={(v) => {
        setPassword(v);
        clearFormFieldError(setFieldErrors, setBanner, 'password');
      }}
      onSubmit={(e) => void submitCredentials(e)}
    />
  );
}

/** URL パラメータからリダイレクト先を読み取るラッパー */
function LoginFormWithParams({ hideTitle }: { hideTitle: boolean }) {
  const params = useSearchParams();
  const { t, ...i18n } = usePublicI18n();
  const returnPath = useMemberReturnPath(params.get('redirect'));
  const verified = memberLoginVerifiedFlash(params.get('verified'), t);

  return (
    <LoginForm
      redirectTo={localizedSafePublicPath(returnPath, i18n)}
      registerHref={memberGuestAuthHref('/member/register', returnPath)}
      verifiedFlash={verified.flash}
      verifiedTone={verified.tone}
      hideTitle={hideTitle}
    />
  );
}

/** 会員ログインフォームの props */
export type MemberLoginFormProps = {
  /** 部品 HTML 側に見出しがあるとき true */
  hideTitle?: boolean;
};

/** 会員ログインフォーム（client エントリ） */
export function MemberLoginForm({ hideTitle = false }: MemberLoginFormProps) {
  const { t } = usePublicI18n();

  return (
    <Suspense
      fallback={<p className='text-center'>{t('ui.common.loading')}</p>}
    >
      <MemberLoginAvailabilityGate>
        <LoginFormWithParams hideTitle={hideTitle} />
      </MemberLoginAvailabilityGate>
    </Suspense>
  );
}
