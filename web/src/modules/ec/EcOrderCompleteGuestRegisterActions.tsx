import { MemberRegisterLegalConsentFields } from '@/components/site/MemberRegisterLegalConsentFields';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import { formAccentSubmitClass } from '@/lib/formControlClass';
import type { SiteSettings } from '@/lib/siteSettingsShared';
import type { Dispatch, SetStateAction } from 'react';

/**
 * 規約同意と「登録して完了」送信
 */
export function EcOrderCompleteGuestRegisterActions({
  settings,
  legalRequired,
  agreePrivacy,
  agreeTerms,
  fieldErrors,
  busy,
  t,
  setAgreePrivacy,
  setAgreeTerms,
  setBanner,
  setFieldErrors,
}: {
  settings: SiteSettings;
  legalRequired: boolean;
  agreePrivacy: boolean;
  agreeTerms: boolean;
  fieldErrors: Record<string, string>;
  busy: boolean;
  t: (key: string) => string;
  setAgreePrivacy: Dispatch<SetStateAction<boolean>>;
  setAgreeTerms: Dispatch<SetStateAction<boolean>>;
  setBanner: Dispatch<SetStateAction<string | null>>;
  setFieldErrors: Dispatch<SetStateAction<Record<string, string>>>;
}) {
  return (
    <>
      {legalRequired ? (
        <MemberRegisterLegalConsentFields
          privacyHtml={settings.memberRegistrationPrivacyHtml ?? ''}
          termsHtml={settings.memberRegistrationTermsHtml ?? ''}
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
      ) : null}
      <div>
        <button
          type='submit'
          disabled={busy || (legalRequired && (!agreePrivacy || !agreeTerms))}
          className={`w-full sm:w-auto ${formAccentSubmitClass}`}
        >
          {busy ? t('ui.member.register.busy') : t('ui.ec.guestRegisterSubmit')}
        </button>
      </div>
    </>
  );
}
