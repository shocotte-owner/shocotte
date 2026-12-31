import { AuthFormAlerts } from '@/components/auth/AuthFormFields';
import { MemberRegisterLegalConsentFields } from '@/components/site/MemberRegisterLegalConsentFields';
import { getApiErrorState } from '@/hooks/useAdminList';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { submitMemberRegistrationLegalConsent } from '@/lib/browserClient';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import { formAlertBanner } from '@/lib/formAlertBanner';
import { formAccentSubmitClass } from '@/lib/formControlClass';
import type {
  AuthUser,
  MemberRegistrationLegalMandatedVersion,
} from '@/lib/types';
import React, { useState } from 'react';

/** 規約再同意パネル（ログイン直後・マイページ共用） */
export function MemberLegalReconsentPanel({
  version,
  onCompleted,
}: {
  version: MemberRegistrationLegalMandatedVersion;
  onCompleted: (user: AuthUser) => void;
}) {
  const { t } = usePublicI18n();
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  /** 再同意を送信する */
  async function submit(e: React.SubmitEvent) {
    e.preventDefault();
    setBanner(null);
    setFieldErrors({});
    setBusy(true);
    try {
      const result = await submitMemberRegistrationLegalConsent();
      onCompleted(result.user);
    } catch (err) {
      const parsed = getApiErrorState(err);
      setBanner(parsed.banner);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className='space-y-4' noValidate>
      <h1 className='text-xl font-bold'>
        {t('ui.member.legal.reconsentTitle')}
      </h1>
      <p className='text-sm text-muted'>
        {t('ui.member.legal.reconsentDescription')}
      </p>
      <AuthFormAlerts banner={formAlertBanner(banner, fieldErrors)} />
      <MemberRegisterLegalConsentFields
        privacyHtml={version.privacyHtml}
        termsHtml={version.termsHtml}
        agreePrivacy={agreePrivacy}
        agreeTerms={agreeTerms}
        onAgreePrivacy={(v) => {
          setAgreePrivacy(v);
          clearFormFieldError(setFieldErrors, setBanner, 'agreePrivacy');
        }}
        onAgreeTerms={(v) => {
          setAgreeTerms(v);
          clearFormFieldError(setFieldErrors, setBanner, 'agreeTerms');
        }}
        fieldErrors={fieldErrors}
        disabled={busy}
      />
      <button
        type='submit'
        disabled={busy || !agreePrivacy || !agreeTerms}
        className={`w-full ${formAccentSubmitClass}`}
      >
        {busy
          ? t('ui.common.submitting')
          : t('ui.member.legal.reconsentSubmit')}
      </button>
    </form>
  );
}
