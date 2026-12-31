import { AdminFlagSelect } from '@/components/admin/AdminFlagSelect';
import { AdminFieldError, AdminInput, AdminLabel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { settingFieldError } from '@/lib/validationErrors';

/** マイページにログイン履歴を表示 */
export const MEMBER_LOGIN_HISTORY_ENABLED_KEY = 'memberLoginHistoryEnabled';
/** 保持件数上限で古い履歴を削除するか */
export const MEMBER_LOGIN_HISTORY_RETENTION_LIMITED_KEY =
  'memberLoginHistoryRetentionLimited';
/** ログイン履歴の最大保持件数（上限 ON 時） */
export const MEMBER_LOGIN_HISTORY_MAX_ENTRIES_KEY =
  'memberLoginHistoryMaxEntries';
/** マイページの最大表示件数 */
export const MEMBER_LOGIN_HISTORY_DISPLAY_MAX_KEY =
  'memberLoginHistoryDisplayMax';

/** 件数入力 + ヒント + エラー */
function CountField({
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
    <div className='space-y-2'>
      <AdminLabel htmlFor={id}>{label}</AdminLabel>
      <AdminInput
        id={id}
        type='number'
        min={1}
        max={100}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className='w-full sm:max-w-xs'
      />
      <p className='text-sm text-slate-500'>{hint}</p>
      <AdminFieldError message={error} />
    </div>
  );
}

/** ログイン履歴の管理設定欄 */
export function MemberLoginHistorySettingFields({
  memberEnabled,
  loginHistoryEnabled,
  retentionLimited,
  loginHistoryMaxEntries,
  loginHistoryDisplayMax,
  onChange,
  disabled,
  fieldErrors,
}: {
  memberEnabled: string;
  loginHistoryEnabled: string;
  retentionLimited: string;
  loginHistoryMaxEntries: string;
  loginHistoryDisplayMax: string;
  onChange: (key: string, value: string) => void;
  disabled?: boolean;
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();
  const memberFieldsDisabled = disabled || memberEnabled !== '1';
  const retentionFieldsDisabled =
    memberFieldsDisabled || retentionLimited !== '1';

  return (
    <div className='space-y-4 border-t border-slate-200 pt-4'>
      <div className='space-y-1'>
        <AdminFlagSelect
          id='member-login-history-enabled'
          label={t('ui.settings.memberLoginHistoryEnabled')}
          value={loginHistoryEnabled}
          onChange={(v) => onChange(MEMBER_LOGIN_HISTORY_ENABLED_KEY, v)}
          disabled={memberFieldsDisabled}
          error={settingFieldError(
            fieldErrors,
            MEMBER_LOGIN_HISTORY_ENABLED_KEY,
          )}
        />
        <p className='text-sm text-slate-500'>
          {t('ui.settings.memberLoginHistoryEnabledHint')}
        </p>
      </div>
      <div className='space-y-1'>
        <AdminFlagSelect
          id='member-login-history-retention-limited'
          label={t('ui.settings.memberLoginHistoryRetentionLimited')}
          value={retentionLimited}
          onChange={(v) =>
            onChange(MEMBER_LOGIN_HISTORY_RETENTION_LIMITED_KEY, v)
          }
          disabled={memberFieldsDisabled}
          error={settingFieldError(
            fieldErrors,
            MEMBER_LOGIN_HISTORY_RETENTION_LIMITED_KEY,
          )}
        />
        <p className='text-sm text-slate-500'>
          {t('ui.settings.memberLoginHistoryRetentionLimitedHint')}
        </p>
      </div>
      <CountField
        id='member-login-history-max-entries'
        label={t('ui.settings.memberLoginHistoryMaxEntries')}
        hint={t('ui.settings.memberLoginHistoryMaxEntriesHint')}
        value={loginHistoryMaxEntries}
        onChange={(v) => onChange(MEMBER_LOGIN_HISTORY_MAX_ENTRIES_KEY, v)}
        disabled={retentionFieldsDisabled}
        error={settingFieldError(
          fieldErrors,
          MEMBER_LOGIN_HISTORY_MAX_ENTRIES_KEY,
        )}
      />
      <CountField
        id='member-login-history-display-max'
        label={t('ui.settings.memberLoginHistoryDisplayMax')}
        hint={t('ui.settings.memberLoginHistoryDisplayMaxHint')}
        value={loginHistoryDisplayMax}
        onChange={(v) => onChange(MEMBER_LOGIN_HISTORY_DISPLAY_MAX_KEY, v)}
        disabled={memberFieldsDisabled}
        error={settingFieldError(
          fieldErrors,
          MEMBER_LOGIN_HISTORY_DISPLAY_MAX_KEY,
        )}
      />
    </div>
  );
}
