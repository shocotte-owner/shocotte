import { AdminFlagSelect } from '@/components/admin/AdminFlagSelect';
import {
  AdminFieldError,
  AdminLabel,
  AdminTextarea,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { settingFieldError } from '@/lib/validationErrors';
import {
  MEMBER_EMAIL_VERIFICATION_ENABLED_KEY,
  MEMBER_ENABLED_KEY,
  MEMBER_LOGIN_ENABLED_KEY,
  MEMBER_MAINTENANCE_ENABLED_KEY,
  MEMBER_MAINTENANCE_MESSAGE_KEY,
  MEMBER_REGISTRATION_ENABLED_KEY,
  MEMBER_WITHDRAWAL_EMAIL_ENABLED_KEY,
} from './memberSettingKeys';

/** 会員メール関連トグル（確認・退会完了） */
function MemberEmailFlagFields({
  emailVerificationEnabled,
  withdrawalEmailEnabled,
  childDisabled,
  onChange,
  fieldErrors,
}: {
  emailVerificationEnabled: string;
  withdrawalEmailEnabled: string;
  childDisabled: boolean;
  onChange: (key: string, value: string) => void;
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();

  return (
    <>
      <AdminFlagSelect
        id='member-email-verification-enabled'
        label={t('ui.settings.memberEmailVerificationEnabled')}
        value={emailVerificationEnabled}
        onChange={(v) => onChange(MEMBER_EMAIL_VERIFICATION_ENABLED_KEY, v)}
        disabled={childDisabled}
        error={settingFieldError(
          fieldErrors,
          MEMBER_EMAIL_VERIFICATION_ENABLED_KEY,
        )}
      />
      <p className='mt-1 text-sm text-slate-500'>
        {t('ui.settings.memberEmailVerificationEnabledHint')}
      </p>
      <AdminFlagSelect
        id='member-withdrawal-email-enabled'
        label={t('ui.settings.memberWithdrawalEmailEnabled')}
        value={withdrawalEmailEnabled}
        onChange={(v) => onChange(MEMBER_WITHDRAWAL_EMAIL_ENABLED_KEY, v)}
        disabled={childDisabled}
        error={settingFieldError(
          fieldErrors,
          MEMBER_WITHDRAWAL_EMAIL_ENABLED_KEY,
        )}
      />
      <p className='mt-1 text-sm text-slate-500'>
        {t('ui.settings.memberWithdrawalEmailEnabledHint')}
      </p>
    </>
  );
}

/** 会員機能だけのメンテナンススイッチと案内文 */
function MemberMaintenanceFields({
  maintenanceEnabled,
  maintenanceMessage,
  onChange,
  onMaintenanceChange,
  disabled,
  fieldErrors,
}: {
  maintenanceEnabled: string;
  maintenanceMessage: string;
  onChange: (key: string, value: string) => void;
  onMaintenanceChange: (value: string) => void;
  disabled?: boolean;
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();

  return (
    <>
      <AdminFlagSelect
        id='member-maintenance-enabled'
        label={t('ui.settings.memberMaintenanceEnabled')}
        value={maintenanceEnabled}
        onChange={(v) => onChange(MEMBER_MAINTENANCE_ENABLED_KEY, v)}
        disabled={disabled}
        error={settingFieldError(fieldErrors, MEMBER_MAINTENANCE_ENABLED_KEY)}
      />
      <p className='text-sm text-slate-500'>
        {t('ui.settings.help.memberMaintenanceEnabled')}
      </p>
      <div>
        <AdminLabel htmlFor='member-maintenance-message'>
          {t('ui.settings.maintenanceMessage')}
        </AdminLabel>
        <AdminTextarea
          id='member-maintenance-message'
          value={maintenanceMessage}
          onChange={(e) => onMaintenanceChange(e.target.value)}
          disabled={disabled}
          rows={4}
          className='mt-2 w-full'
          placeholder={t('ui.settings.maintenanceMessagePlaceholder')}
        />
        <p className='mt-1 text-sm text-slate-500'>
          {t('ui.settings.help.maintenanceMessage')}
        </p>
        <AdminFieldError
          message={settingFieldError(
            fieldErrors,
            MEMBER_MAINTENANCE_MESSAGE_KEY,
          )}
        />
      </div>
    </>
  );
}

/** 会員機能・登録・ログイン・メンテナンス案内 */
export function MemberSiteAccessFields({
  memberEnabled,
  registrationEnabled,
  loginEnabled,
  emailVerificationEnabled,
  withdrawalEmailEnabled,
  maintenanceEnabled,
  maintenanceMessage,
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
  onChange: (key: string, value: string) => void;
  onMaintenanceChange: (value: string) => void;
  /** locale 非依存欄 */
  disabled?: boolean;
  /** メンテナンス案内など locale 依存文言 */
  contentDisabled?: boolean;
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();
  const childDisabled = disabled || memberEnabled !== '1';
  const maintenanceDisabled =
    (contentDisabled ?? disabled) || memberEnabled !== '1';

  return (
    <>
      <AdminFlagSelect
        id='member-enabled'
        label={t('ui.settings.memberFeature')}
        value={memberEnabled}
        onChange={(v) => onChange(MEMBER_ENABLED_KEY, v)}
        disabled={disabled}
        error={settingFieldError(fieldErrors, MEMBER_ENABLED_KEY)}
      />
      <AdminFlagSelect
        id='member-registration-enabled'
        label={t('ui.settings.memberRegistration')}
        value={registrationEnabled}
        onChange={(v) => onChange(MEMBER_REGISTRATION_ENABLED_KEY, v)}
        disabled={childDisabled}
        error={settingFieldError(fieldErrors, MEMBER_REGISTRATION_ENABLED_KEY)}
      />
      <AdminFlagSelect
        id='member-login-enabled'
        label={t('ui.settings.memberLogin')}
        value={loginEnabled}
        onChange={(v) => onChange(MEMBER_LOGIN_ENABLED_KEY, v)}
        disabled={childDisabled}
        error={settingFieldError(fieldErrors, MEMBER_LOGIN_ENABLED_KEY)}
      />
      <MemberEmailFlagFields
        emailVerificationEnabled={emailVerificationEnabled}
        withdrawalEmailEnabled={withdrawalEmailEnabled}
        childDisabled={childDisabled}
        onChange={onChange}
        fieldErrors={fieldErrors}
      />
      <MemberMaintenanceFields
        maintenanceEnabled={maintenanceEnabled}
        maintenanceMessage={maintenanceMessage}
        onChange={onChange}
        onMaintenanceChange={onMaintenanceChange}
        disabled={maintenanceDisabled}
        fieldErrors={fieldErrors}
      />
    </>
  );
}
