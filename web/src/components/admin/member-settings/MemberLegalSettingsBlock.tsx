import { MemberRegistrationLegalSettingFields } from '@/components/admin/MemberRegistrationLegalSettingFields';

/** 会員規約・プライバシー設定ブロック */
export function MemberLegalSettingsBlock({
  memberEnabled,
  legalEnabled,
  privacyHtml,
  termsHtml,
  legalBodyChanged,
  requestReconsent,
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
  legalBodyChanged: boolean;
  requestReconsent: boolean;
  onChange: (key: string, value: string) => void;
  onPrivacyChange: (value: string) => void;
  onTermsChange: (value: string) => void;
  onRequestReconsentChange?: (request: boolean) => void;
  disabled?: boolean;
  contentDisabled?: boolean;
  fieldErrors: Record<string, string>;
}) {
  return (
    <MemberRegistrationLegalSettingFields
      memberEnabled={memberEnabled}
      legalEnabled={legalEnabled}
      privacyHtml={privacyHtml}
      termsHtml={termsHtml}
      legalBodyChanged={legalBodyChanged}
      requestReconsent={requestReconsent}
      onChange={onChange}
      onPrivacyChange={onPrivacyChange}
      onTermsChange={onTermsChange}
      onRequestReconsentChange={onRequestReconsentChange}
      disabled={disabled}
      contentDisabled={contentDisabled}
      fieldErrors={fieldErrors}
    />
  );
}
