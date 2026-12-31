import { MemberLoginHistorySettingFields } from '@/components/admin/MemberLoginHistorySettingFields';
import { MemberPasswordPolicyFields } from './MemberPasswordPolicyFields';
import { MemberSiteAccessFields } from './MemberSiteAccessFields';

/** 会員設定の規約 HTML 以外の欄 */
export function MemberNonLegalSettingsBlock({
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
  onChange,
  onMaintenanceChange,
  disabled,
  contentDisabled,
  fieldErrors,
}: {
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
  onChange: (key: string, value: string) => void;
  onMaintenanceChange: (value: string) => void;
  disabled?: boolean;
  contentDisabled?: boolean;
  fieldErrors: Record<string, string>;
}) {
  return (
    <>
      <MemberSiteAccessFields
        memberEnabled={memberEnabled}
        registrationEnabled={registrationEnabled}
        loginEnabled={loginEnabled}
        emailVerificationEnabled={emailVerificationEnabled}
        withdrawalEmailEnabled={withdrawalEmailEnabled}
        maintenanceEnabled={maintenanceEnabled}
        maintenanceMessage={maintenanceMessage}
        onChange={onChange}
        onMaintenanceChange={onMaintenanceChange}
        disabled={disabled}
        contentDisabled={contentDisabled}
        fieldErrors={fieldErrors}
      />
      <MemberPasswordPolicyFields
        memberEnabled={memberEnabled}
        passwordMinLength={passwordMinLength}
        requireLetter={requireLetter}
        requireNumber={requireNumber}
        requireSymbol={requireSymbol}
        onChange={onChange}
        disabled={disabled}
        fieldErrors={fieldErrors}
      />
      <MemberLoginHistorySettingFields
        memberEnabled={memberEnabled}
        loginHistoryEnabled={loginHistoryEnabled}
        retentionLimited={retentionLimited}
        loginHistoryMaxEntries={loginHistoryMaxEntries}
        loginHistoryDisplayMax={loginHistoryDisplayMax}
        onChange={onChange}
        disabled={disabled}
        fieldErrors={fieldErrors}
      />
    </>
  );
}
