import { AdminFlagSelect } from '@/components/admin/AdminFlagSelect';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { AdminFieldError, AdminLabel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { settingFieldError } from '@/lib/validationErrors';

/** 会員登録時に規約・プライバシーを表示する */
export const MEMBER_REGISTRATION_LEGAL_ENABLED_KEY =
  'memberRegistrationLegalEnabled';
/** プライバシーポリシー HTML */
export const MEMBER_REGISTRATION_PRIVACY_HTML_KEY =
  'memberRegistrationPrivacyHtml';
/** 会員規約 HTML */
export const MEMBER_REGISTRATION_TERMS_HTML_KEY = 'memberRegistrationTermsHtml';

/** 規約 HTML 1 欄 */
function LegalHtmlField({
  id,
  label,
  hint,
  value,
  onChange,
  disabled,
  error,
}: {
  id: string;
  label: string;
  hint: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
}) {
  return (
    <div>
      <AdminLabel htmlFor={id}>{label}</AdminLabel>
      <p className='mt-1 text-sm text-slate-500'>{hint}</p>
      <div
        id={id}
        className={`mt-2 ${disabled ? 'pointer-events-none opacity-50' : ''}`}
      >
        <RichTextEditor value={value} onChange={onChange} minHeight='8rem' />
      </div>
      <AdminFieldError message={error} />
    </div>
  );
}

/** 再同意チェック欄 */
function RequestReconsentField({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='space-y-1'>
      <label className='flex items-start gap-2 text-sm text-slate-900'>
        <input
          type='checkbox'
          className='mt-1'
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          disabled={disabled}
        />
        <span>{t('ui.settings.memberRegistrationLegalRequestReconsent')}</span>
      </label>
      <p className='text-sm text-slate-500'>
        {t('ui.settings.memberRegistrationLegalRequestReconsentHint')}
      </p>
    </div>
  );
}

/** 会員登録時の規約・プライバシー設定欄 */
export function MemberRegistrationLegalSettingFields({
  memberEnabled,
  legalEnabled,
  privacyHtml,
  termsHtml,
  legalBodyChanged = false,
  requestReconsent = false,
  onChange,
  onPrivacyChange,
  onTermsChange,
  onRequestReconsentChange,
  disabled,
  contentDisabled,
  fieldErrors,
}: {
  memberEnabled: string;
  legalEnabled: string;
  privacyHtml: string;
  termsHtml: string;
  legalBodyChanged?: boolean;
  requestReconsent?: boolean;
  onChange: (key: string, value: string) => void;
  onPrivacyChange: (value: string) => void;
  onTermsChange: (value: string) => void;
  onRequestReconsentChange?: (request: boolean) => void;
  /** locale 非依存（規約 ON／再同意） */
  disabled?: boolean;
  /** 規約 HTML など locale 依存文言 */
  contentDisabled?: boolean;
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();
  const memberFieldsDisabled = disabled || memberEnabled !== '1';
  const legalHtmlDisabled =
    (contentDisabled ?? disabled) || memberEnabled !== '1';
  const showReconsent =
    legalEnabled === '1' && !memberFieldsDisabled && legalBodyChanged;

  return (
    <div className='space-y-4 border-t border-slate-200 pt-4'>
      <div className='space-y-1'>
        <AdminFlagSelect
          id='member-registration-legal-enabled'
          label={t('ui.settings.memberRegistrationLegalEnabled')}
          value={legalEnabled}
          onChange={(v) => onChange(MEMBER_REGISTRATION_LEGAL_ENABLED_KEY, v)}
          disabled={memberFieldsDisabled}
          error={settingFieldError(
            fieldErrors,
            MEMBER_REGISTRATION_LEGAL_ENABLED_KEY,
          )}
        />
        <p className='text-sm text-slate-500'>
          {t('ui.settings.memberRegistrationLegalEnabledHint')}
        </p>
      </div>
      <LegalHtmlField
        id='member-registration-privacy-html'
        label={t('ui.settings.memberRegistrationPrivacyHtml')}
        hint={t('ui.settings.memberRegistrationPrivacyHtmlHint')}
        value={privacyHtml}
        onChange={onPrivacyChange}
        disabled={legalHtmlDisabled}
        error={settingFieldError(
          fieldErrors,
          MEMBER_REGISTRATION_PRIVACY_HTML_KEY,
        )}
      />
      <LegalHtmlField
        id='member-registration-terms-html'
        label={t('ui.settings.memberRegistrationTermsHtml')}
        hint={t('ui.settings.memberRegistrationTermsHtmlHint')}
        value={termsHtml}
        onChange={onTermsChange}
        disabled={legalHtmlDisabled}
        error={settingFieldError(
          fieldErrors,
          MEMBER_REGISTRATION_TERMS_HTML_KEY,
        )}
      />
      {showReconsent ? (
        <RequestReconsentField
          checked={requestReconsent}
          onChange={(checked) => onRequestReconsentChange?.(checked)}
          disabled={disabled}
        />
      ) : null}
    </div>
  );
}
