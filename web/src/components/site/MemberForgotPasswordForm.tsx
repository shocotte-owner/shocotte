'use client';

import {
  AuthFormAlerts,
  AuthFormField,
} from '@/components/auth/AuthFormFields';
import { LocalizedPublicLink } from '@/components/site/LocalizedPublicLink';
import { MemberLoginAvailabilityGate } from '@/components/site/MemberLoginAvailabilityGate';
import { getApiErrorState } from '@/hooks/useAdminList';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { requestPasswordReset } from '@/lib/browserClient';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import { formAlertBanner } from '@/lib/formAlertBanner';
import { formAccentSubmitClass } from '@/lib/formControlClass';
import React, { useState } from 'react';

/** パスワード再設定メール送信フォーム本体 */
function ForgotPasswordFields({ hideTitle }: { hideTitle: boolean }) {
  const { t } = usePublicI18n();
  const [email, setEmail] = useState('');
  const [banner, setBanner] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  /** パスワード再設定メール送信を申請する */
  async function submit(e: React.SubmitEvent) {
    e.preventDefault();
    setBanner(null);
    setFieldErrors({});
    setBusy(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      const parsed = getApiErrorState(err);
      setBanner(parsed.banner);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className='mx-auto max-w-sm space-y-4'>
        <h1 className='text-xl font-bold'>
          {t('ui.member.forgotPassword.sentTitle')}
        </h1>
        <p className='text-sm text-muted'>
          {t('ui.member.forgotPassword.sentDescription')}
        </p>
        <LocalizedPublicLink
          href='/member/login'
          className='text-sm text-accent hover:underline'
        >
          {t('ui.member.login.backToLoginScreen')}
        </LocalizedPublicLink>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className='mx-auto max-w-sm space-y-4' noValidate>
      {hideTitle ? null : (
        <h1 className='text-xl font-bold'>
          {t('ui.member.forgotPassword.title')}
        </h1>
      )}
      <p className='text-sm text-muted'>
        {t('ui.member.forgotPassword.description')}
      </p>
      <AuthFormAlerts banner={formAlertBanner(banner, fieldErrors)} />
      <AuthFormField
        id='forgot-email'
        label={t('ui.common.email')}
        type='email'
        value={email}
        onChange={(v) => {
          setEmail(v);
          clearFormFieldError(setFieldErrors, setBanner, 'email');
        }}
        error={fieldErrors.email}
        autoComplete='username'
        required
        disabled={busy}
      />
      <button
        type='submit'
        disabled={busy}
        className={`w-full ${formAccentSubmitClass}`}
      >
        {busy ? t('ui.common.submitting') : t('ui.common.submit')}
      </button>
      <LocalizedPublicLink
        href='/member/login'
        className='text-sm text-accent hover:underline'
      >
        {t('ui.member.login.backToLoginScreen')}
      </LocalizedPublicLink>
    </form>
  );
}

/** パスワード再設定メール送信フォームの props */
export type MemberForgotPasswordFormProps = {
  /** 部品 HTML 側に見出しがあるとき true */
  hideTitle?: boolean;
};

/** パスワード再設定メール送信フォーム（client エントリ） */
export function MemberForgotPasswordForm({
  hideTitle = false,
}: MemberForgotPasswordFormProps) {
  return (
    <MemberLoginAvailabilityGate>
      <ForgotPasswordFields hideTitle={hideTitle} />
    </MemberLoginAvailabilityGate>
  );
}
