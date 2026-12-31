import { MemberLegalSettingsBlock } from './MemberLegalSettingsBlock';
import { MemberNonLegalSettingsBlock } from './MemberNonLegalSettingsBlock';

/** 会員機能の管理設定 */
type MemberSettingSectionProps = {
  memberEnabled: string;
  registrationEnabled: string;
  loginEnabled: string;
  emailVerificationEnabled: string;
  withdrawalEmailEnabled: string;
  maintenanceEnabled: string;
  maintenanceMessage: string;
  passwordMinLength: string;
  requireLetter: string;
  requireNumber: string;
  requireSymbol: string;
  loginHistoryEnabled: string;
  retentionLimited: string;
  loginHistoryMaxEntries: string;
  loginHistoryDisplayMax: string;
  legalEnabled: string;
  privacyHtml: string;
  termsHtml: string;
  legalBodyChanged?: boolean;
  requestReconsent?: boolean;
  onChange: (key: string, value: string) => void;
  onMaintenanceChange: (value: string) => void;
  onPrivacyChange: (value: string) => void;
  onTermsChange: (value: string) => void;
  onRequestReconsentChange?: (request: boolean) => void;
  /** locale 非依存欄（保存中または非主言語編集時） */
  disabled?: boolean;
  /** locale 依存文言欄（保存中のみ） */
  contentDisabled?: boolean;
  fieldErrors?: Record<string, string>;
};

/** 会員機能の管理設定 */
export function MemberSettingSection({
  memberEnabled,
  registrationEnabled,
  loginEnabled,
  emailVerificationEnabled,
  withdrawalEmailEnabled,
  maintenanceEnabled,
  maintenanceMessage,
  passwordMinLength,
  requireLetter,
  requireNumber,
  requireSymbol,
  loginHistoryEnabled,
  retentionLimited,
  loginHistoryMaxEntries,
  loginHistoryDisplayMax,
  legalEnabled,
  privacyHtml,
  termsHtml,
  legalBodyChanged = false,
  requestReconsent = false,
  onChange,
  onMaintenanceChange,
  onPrivacyChange,
  onTermsChange,
  onRequestReconsentChange,
  disabled,
  contentDisabled,
  fieldErrors = {},
}: MemberSettingSectionProps) {
  const localeContentDisabled = contentDisabled ?? disabled;

  return (
    <div className='space-y-4'>
      <MemberNonLegalSettingsBlock
        memberEnabled={memberEnabled}
        registrationEnabled={registrationEnabled}
        loginEnabled={loginEnabled}
        emailVerificationEnabled={emailVerificationEnabled}
        withdrawalEmailEnabled={withdrawalEmailEnabled}
        maintenanceEnabled={maintenanceEnabled}
        maintenanceMessage={maintenanceMessage}
        passwordMinLength={passwordMinLength}
        requireLetter={requireLetter}
        requireNumber={requireNumber}
        requireSymbol={requireSymbol}
        loginHistoryEnabled={loginHistoryEnabled}
        retentionLimited={retentionLimited}
        loginHistoryMaxEntries={loginHistoryMaxEntries}
        loginHistoryDisplayMax={loginHistoryDisplayMax}
        onChange={onChange}
        onMaintenanceChange={onMaintenanceChange}
        disabled={disabled}
        contentDisabled={localeContentDisabled}
        fieldErrors={fieldErrors}
      />
      <MemberLegalSettingsBlock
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
        contentDisabled={localeContentDisabled}
        fieldErrors={fieldErrors}
      />
    </div>
  );
}
