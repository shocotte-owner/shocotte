'use client';

import {
  AuthFormAlerts,
  AuthFormField,
} from '@/components/auth/AuthFormFields';
import { LocalizedPublicLink } from '@/components/site/LocalizedPublicLink';
import { MemberPublicSettingsLoadError } from '@/components/site/MemberPublicSettingsLoadError';
import { getApiErrorState } from '@/hooks/useAdminList';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { usePublicSettingsLoad } from '@/hooks/usePublicSettingsLoad';
import { completePasswordReset } from '@/lib/browserClient';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import { formAlertBanner } from '@/lib/formAlertBanner';
import { formAccentSubmitClass } from '@/lib/formControlClass';
import { memberPasswordHint } from '@/lib/memberPasswordHint';
import type { SiteSettings } from '@/lib/siteSettingsShared';
import React, { Suspense, useState } from 'react';
import { match } from 'ts-pattern';

/** パスワード再設定フォーム */
function ResetForm({
  token,
  email,
  settings,
  hideTitle,
}: {
  token: string;
  email: string;
  settings: SiteSettings;
  hideTitle: boolean;
}) {
  const { t } = usePublicI18n();
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [banner, setBanner] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  /** 新しいパスワードを確定する */
  async function submit(e: React.SubmitEvent) {
    e.preventDefault();
    setBanner(null);
    setFieldErrors({});
    setBusy(true);
    try {
      await completePasswordReset({
        email,
        token,
        password,
        passwordConfirmation,
      });
      setDone(true);
    } catch (err) {
      const parsed = getApiErrorState(err);
      setBanner(parsed.banner);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className='mx-auto max-w-sm space-y-4'>
        <h1 className='text-xl font-bold'>
          {t('ui.member.resetPassword.updatedTitle')}
        </h1>
        <LocalizedPublicLink
          href='/member/login'
          className='text-sm text-accent hover:underline'
        >
          {t('ui.member.login.toLoginScreen')}
        </LocalizedPublicLink>
      </div>
    );
  }

  if (!token || !email) {
    return (
      <div className='mx-auto max-w-sm space-y-4'>
        <AuthFormAlerts banner={t('ui.member.resetPassword.invalidLink')} />
        <LocalizedPublicLink
          href='/member/forgot-password'
          className='text-sm text-accent hover:underline'
        >
          {t('ui.member.resetPassword.requestAgain')}
        </LocalizedPublicLink>
      </div>
    );
  }

  return (
    <ResetPasswordFields
      settings={settings}
      password={password}
      passwordConfirmation={passwordConfirmation}
      banner={banner}
      fieldErrors={fieldErrors}
      busy={busy}
      hideTitle={hideTitle}
      onPasswordChange={(v) => {
        setPassword(v);
        clearFormFieldError(setFieldErrors, setBanner, 'password');
      }}
      onPasswordConfirmationChange={(v) => {
        setPasswordConfirmation(v);
        clearFormFieldError(setFieldErrors, setBanner, 'passwordConfirmation');
      }}
      onSubmit={submit}
    />
  );
}

/** 新パスワード入力 UI */
function ResetPasswordFields({
  settings,
  password,
  passwordConfirmation,
  banner,
  fieldErrors,
  busy,
  hideTitle,
  onPasswordChange,
  onPasswordConfirmationChange,
  onSubmit,
}: {
  settings: SiteSettings;
  password: string;
  passwordConfirmation: string;
  banner: string | null;
  fieldErrors: Record<string, string>;
  busy: boolean;
  hideTitle: boolean;
  onPasswordChange: (v: string) => void;
  onPasswordConfirmationChange: (v: string) => void;
  onSubmit: (e: React.SubmitEvent) => void;
}) {
  const { t } = usePublicI18n();

  return (
    <form onSubmit={onSubmit} className='mx-auto max-w-sm space-y-4' noValidate>
      {hideTitle ? null : (
        <h1 className='text-xl font-bold'>
          {t('ui.member.resetPassword.newTitle')}
        </h1>
      )}
      <AuthFormAlerts banner={formAlertBanner(banner, fieldErrors)} />
      <AuthFormField
        id='reset-password'
        label={memberPasswordHint(settings, t)}
        type='password'
        value={password}
        onChange={onPasswordChange}
        error={fieldErrors.password}
        autoComplete='new-password'
        required
        disabled={busy}
      />
      <AuthFormField
        id='reset-password-confirm'
        label={t('ui.common.passwordConfirm')}
        type='password'
        value={passwordConfirmation}
        onChange={onPasswordConfirmationChange}
        error={fieldErrors.passwordConfirmation}
        autoComplete='new-password'
        required
        disabled={busy}
      />
      <button
        type='submit'
        disabled={busy}
        className={`w-full ${formAccentSubmitClass}`}
      >
        {busy
          ? t('ui.member.resetPassword.busy')
          : t('ui.member.resetPassword.action')}
      </button>
    </form>
  );
}

/** URL パラメータからトークンとメールを読み取るラッパー */
function ResetFormWithParams({ hideTitle }: { hideTitle: boolean }) {
  const { status, retry } = usePublicSettingsLoad();
  const { t } = usePublicI18n();
  const params =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams();

  return match(status)
    .with({ kind: 'loading' }, () => (
      <p className='text-center'>{t('ui.common.loading')}</p>
    ))
    .with({ kind: 'error' }, () => (
      <MemberPublicSettingsLoadError onRetry={retry} />
    ))
    .with({ kind: 'ready' }, ({ settings }) => (
      <ResetForm
        token={params.get('token') ?? ''}
        email={params.get('email') ?? ''}
        settings={settings}
        hideTitle={hideTitle}
      />
    ))
    .exhaustive();
}

/** 会員パスワード再設定フォームの props */
export type MemberResetPasswordFormProps = {
  /** 部品 HTML 側に見出しがあるとき true */
  hideTitle?: boolean;
};

/** 会員パスワード再設定フォーム（client エントリ） */
export function MemberResetPasswordForm({
  hideTitle = false,
}: MemberResetPasswordFormProps) {
  const { t } = usePublicI18n();

  return (
    <Suspense
      fallback={<p className='text-center'>{t('ui.common.loading')}</p>}
    >
      <ResetFormWithParams hideTitle={hideTitle} />
    </Suspense>
  );
}
