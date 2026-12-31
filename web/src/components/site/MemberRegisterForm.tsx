'use client';

import {
  AuthFormAlerts,
  AuthFormField,
} from '@/components/auth/AuthFormFields';
import { MemberLoginPageLink } from '@/components/site/LocalizedPublicLink';
import {
  isMemberRegistrationAvailable,
  MemberAuthSettingsMessage,
} from '@/components/site/MemberAuthSettingsMessage';
import { MemberEmailVerificationPending } from '@/components/site/MemberEmailVerificationPending';
import { MemberPublicSettingsLoadError } from '@/components/site/MemberPublicSettingsLoadError';
import { MemberRegisterLegalConsentFields } from '@/components/site/MemberRegisterLegalConsentFields';
import { getApiErrorState } from '@/hooks/useAdminList';
import { useMemberReturnPath } from '@/hooks/useMemberReturnPath';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { usePublicSettingsLoad } from '@/hooks/usePublicSettingsLoad';
import { memberRegister } from '@/lib/browserClient';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import { formAlertBanner } from '@/lib/formAlertBanner';
import { formAccentSubmitClass } from '@/lib/formControlClass';
import { localizedSafePublicPath } from '@/lib/localizedSafePublicPath';
import { memberPasswordHint } from '@/lib/memberPasswordHint';
import { settingFlag, type SiteSettings } from '@/lib/siteSettingsShared';
import { useSearchParams } from 'next/navigation';
import React, { Suspense, useState } from 'react';
import { match } from 'ts-pattern';

/** 登録フォーム本体（設定読込後） */
function MemberRegisterFields({
  publicSettings,
  legalRequired,
  hideTitle,
  returnPath,
}: {
  publicSettings: SiteSettings;
  legalRequired: boolean;
  hideTitle: boolean;
  returnPath: string | null;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const i18n = usePublicI18n();
  const { t } = i18n;

  /** 会員登録を送信する */
  async function submit(e: React.SubmitEvent) {
    e.preventDefault();
    setBanner(null);
    setFieldErrors({});
    setBusy(true);
    try {
      const result = await memberRegister({
        email,
        password,
        ...(legalRequired
          ? { agreePrivacy: '1' as const, agreeTerms: '1' as const }
          : {}),
        ...(returnPath !== null ? { redirect: returnPath } : {}),
      });
      if (result.emailVerificationRequired) {
        setPendingEmail(email);
        return;
      }
      window.location.assign(
        localizedSafePublicPath(returnPath ?? '/member/account', i18n),
      );
    } catch (err) {
      const parsed = getApiErrorState(err);
      setBanner(parsed.banner);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  if (pendingEmail !== null) {
    return (
      <MemberEmailVerificationPending
        email={pendingEmail}
        title={t('ui.member.register.verificationTitle')}
        pendingMessage={t('ui.member.register.verificationPending')}
        loginRedirect={returnPath ?? undefined}
      />
    );
  }

  return (
    <RegisterCredentialsForm
      publicSettings={publicSettings}
      legalRequired={legalRequired}
      email={email}
      password={password}
      agreePrivacy={agreePrivacy}
      agreeTerms={agreeTerms}
      banner={banner}
      fieldErrors={fieldErrors}
      busy={busy}
      hideTitle={hideTitle}
      loginRedirect={returnPath}
      onEmailChange={(v) => {
        setEmail(v);
        clearFormFieldError(setFieldErrors, setBanner, 'email');
      }}
      onPasswordChange={(v) => {
        setPassword(v);
        clearFormFieldError(setFieldErrors, setBanner, 'password');
      }}
      onAgreePrivacy={(v) => {
        setAgreePrivacy(v);
        clearFormFieldError(setFieldErrors, setBanner, 'agreePrivacy');
      }}
      onAgreeTerms={(v) => {
        setAgreeTerms(v);
        clearFormFieldError(setFieldErrors, setBanner, 'agreeTerms');
      }}
      onSubmit={submit}
    />
  );
}

/** 会員登録の入力 UI */
function RegisterCredentialsForm({
  publicSettings,
  legalRequired,
  email,
  password,
  agreePrivacy,
  agreeTerms,
  banner,
  fieldErrors,
  busy,
  hideTitle,
  loginRedirect,
  onEmailChange,
  onPasswordChange,
  onAgreePrivacy,
  onAgreeTerms,
  onSubmit,
}: {
  publicSettings: SiteSettings;
  legalRequired: boolean;
  email: string;
  password: string;
  agreePrivacy: boolean;
  agreeTerms: boolean;
  banner: string | null;
  fieldErrors: Record<string, string>;
  busy: boolean;
  hideTitle: boolean;
  loginRedirect: string | null;
  onEmailChange: (v: string) => void;
  onPasswordChange: (v: string) => void;
  onAgreePrivacy: (v: boolean) => void;
  onAgreeTerms: (v: boolean) => void;
  onSubmit: (e: React.SubmitEvent) => void;
}) {
  const { t } = usePublicI18n();

  return (
    <form onSubmit={onSubmit} className='space-y-4' noValidate>
      {hideTitle ? null : (
        <h1 className='text-xl font-bold'>{t('ui.member.register.title')}</h1>
      )}
      <AuthFormAlerts banner={formAlertBanner(banner, fieldErrors)} />
      <AuthFormField
        id='register-email'
        label={t('ui.common.email')}
        type='email'
        value={email}
        onChange={onEmailChange}
        error={fieldErrors.email}
        autoComplete='email'
        required
        disabled={busy}
      />
      <AuthFormField
        id='register-password'
        label={memberPasswordHint(publicSettings, t)}
        type='password'
        value={password}
        onChange={onPasswordChange}
        error={fieldErrors.password}
        autoComplete='new-password'
        required
        disabled={busy}
      />
      {legalRequired ? (
        <MemberRegisterLegalConsentFields
          privacyHtml={publicSettings.memberRegistrationPrivacyHtml ?? ''}
          termsHtml={publicSettings.memberRegistrationTermsHtml ?? ''}
          agreePrivacy={agreePrivacy}
          agreeTerms={agreeTerms}
          onAgreePrivacy={onAgreePrivacy}
          onAgreeTerms={onAgreeTerms}
          fieldErrors={fieldErrors}
          disabled={busy}
        />
      ) : null}
      <button
        type='submit'
        disabled={busy || (legalRequired && (!agreePrivacy || !agreeTerms))}
        className={`w-full ${formAccentSubmitClass}`}
      >
        {busy ? t('ui.member.register.busy') : t('ui.member.register.action')}
      </button>
      <p className='text-center text-sm'>
        <MemberLoginPageLink redirect={loginRedirect ?? undefined}>
          {t('ui.member.register.hasAccount')}
        </MemberLoginPageLink>
      </p>
    </form>
  );
}

/**
 * 公開設定取得後の登録画面
 *
 * @param settings   公開設定
 * @param hideTitle  部品 HTML 側に見出しがあるとき
 * @param returnPath 登録前の戻り先
 */
function MemberRegisterReady({
  settings,
  hideTitle,
  returnPath,
}: {
  settings: SiteSettings;
  hideTitle: boolean;
  returnPath: string | null;
}) {
  const { t } = usePublicI18n();
  const registrationAvailable = isMemberRegistrationAvailable(settings);

  return (
    <div className='mx-auto max-w-sm space-y-4'>
      <MemberAuthSettingsMessage settings={settings} />
      {!registrationAvailable ? (
        <p className='text-center text-sm'>
          <MemberLoginPageLink redirect={returnPath ?? undefined}>
            {t('ui.member.login.toLoginPage')}
          </MemberLoginPageLink>
        </p>
      ) : (
        <MemberRegisterFields
          publicSettings={settings}
          legalRequired={settingFlag(settings.memberRegistrationLegalRequired)}
          hideTitle={hideTitle}
          returnPath={returnPath}
        />
      )}
    </div>
  );
}

/** クエリから戻り先を読んで登録画面を出す */
function MemberRegisterWithParams({ hideTitle }: { hideTitle: boolean }) {
  const params = useSearchParams();
  const { status, retry } = usePublicSettingsLoad();
  const { t } = usePublicI18n();
  const returnPath = useMemberReturnPath(params.get('redirect'));

  return match(status)
    .with({ kind: 'loading' }, () => (
      <p className='text-center'>{t('ui.common.loading')}</p>
    ))
    .with({ kind: 'error' }, () => (
      <MemberPublicSettingsLoadError onRetry={retry} />
    ))
    .with({ kind: 'ready' }, ({ settings }) => (
      <MemberRegisterReady
        settings={settings}
        hideTitle={hideTitle}
        returnPath={returnPath}
      />
    ))
    .exhaustive();
}

/** 会員登録フォームの props */
export type MemberRegisterFormProps = {
  /** 部品 HTML 側に見出しがあるとき true */
  hideTitle?: boolean;
};

/** 会員登録フォーム（client エントリ） */
export function MemberRegisterForm({
  hideTitle = false,
}: MemberRegisterFormProps) {
  const { t } = usePublicI18n();

  return (
    <Suspense
      fallback={<p className='text-center'>{t('ui.common.loading')}</p>}
    >
      <MemberRegisterWithParams hideTitle={hideTitle} />
    </Suspense>
  );
}
