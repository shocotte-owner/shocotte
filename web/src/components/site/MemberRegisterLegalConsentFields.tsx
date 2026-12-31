import { SanitizedHtml } from '@/components/SanitizedHtml';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { formScrollPanelClass } from '@/lib/formControlClass';

/** 規約同意チェック（必須時のみ表示） */
export function MemberRegisterLegalConsentFields({
  privacyHtml,
  termsHtml,
  agreePrivacy,
  agreeTerms,
  onAgreePrivacy,
  onAgreeTerms,
  fieldErrors,
  disabled,
}: {
  privacyHtml: string;
  termsHtml: string;
  agreePrivacy: boolean;
  agreeTerms: boolean;
  onAgreePrivacy: (value: boolean) => void;
  onAgreeTerms: (value: boolean) => void;
  fieldErrors: Record<string, string>;
  disabled: boolean;
}) {
  const { t } = usePublicI18n();

  return (
    <div className='space-y-4'>
      <div className='space-y-2'>
        <p className='text-sm font-medium'>
          {t('ui.member.legal.privacyPolicy')}
        </p>
        <SanitizedHtml html={privacyHtml} className={formScrollPanelClass} />
        <label className='flex items-start gap-2 text-sm'>
          <input
            type='checkbox'
            checked={agreePrivacy}
            onChange={(e) => onAgreePrivacy(e.target.checked)}
            disabled={disabled}
            className='mt-1'
            required
          />
          <span>{t('ui.member.legal.agreePrivacy')}</span>
        </label>
        {fieldErrors.agreePrivacy ? (
          <p className='text-sm text-red-600'>{fieldErrors.agreePrivacy}</p>
        ) : null}
      </div>
      <div className='space-y-2'>
        <p className='text-sm font-medium'>{t('ui.member.legal.terms')}</p>
        <SanitizedHtml html={termsHtml} className={formScrollPanelClass} />
        <label className='flex items-start gap-2 text-sm'>
          <input
            type='checkbox'
            checked={agreeTerms}
            onChange={(e) => onAgreeTerms(e.target.checked)}
            disabled={disabled}
            className='mt-1'
            required
          />
          <span>{t('ui.member.legal.agreeTerms')}</span>
        </label>
        {fieldErrors.agreeTerms ? (
          <p className='text-sm text-red-600'>{fieldErrors.agreeTerms}</p>
        ) : null}
      </div>
    </div>
  );
}
