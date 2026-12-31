import { AdminFlagSelect } from '@/components/admin/AdminFlagSelect';
import type { SettingRow } from '@/components/admin/SettingFieldControl';
import {
  AdminFieldError,
  AdminLabel,
  AdminPageSection,
  AdminSelect,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { settingRowValue } from '@/lib/adminSettingsKeys';
import { settingFieldError } from '@/lib/validationErrors';

/** 管理画面の二段階認証 ON/OFF */
export const ADMIN_TWO_FACTOR_ENABLED_KEY = 'adminTwoFactorEnabled';

/** 管理画面の認証方法 */
export const ADMIN_TWO_FACTOR_METHOD_KEY = 'adminTwoFactorMethod';

/** サイト情報の「管理画面のログイン」が保存するキー */
export const ADMIN_LOGIN_SETTING_KEYS = new Set([
  ADMIN_TWO_FACTOR_ENABLED_KEY,
  ADMIN_TWO_FACTOR_METHOD_KEY,
]);

/** サイト情報の管理ログイン設定 */
export function AdminLoginSettingsSection({
  rows,
  onChange,
  disabled,
  fieldErrors = {},
}: {
  rows: SettingRow[];
  onChange: (key: string, value: string) => void;
  disabled?: boolean;
  fieldErrors?: Record<string, string>;
}) {
  const { t } = useAdminI18n();
  const enabled = settingRowValue(rows, ADMIN_TWO_FACTOR_ENABLED_KEY, '0');
  const method = settingRowValue(rows, ADMIN_TWO_FACTOR_METHOD_KEY, 'totp');
  const enabledError = settingFieldError(
    fieldErrors,
    ADMIN_TWO_FACTOR_ENABLED_KEY,
  );
  const methodError = settingFieldError(
    fieldErrors,
    ADMIN_TWO_FACTOR_METHOD_KEY,
  );

  return (
    <AdminPageSection
      title={t('ui.settings.adminLoginTitle')}
      description={t('ui.settings.adminLoginDescription')}
    >
      <div className='mb-4 space-y-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700'>
        <h3 className='font-medium'>
          {t('ui.settings.adminTwoFactorSetupTitle')}
        </h3>
        <p>{t('ui.settings.adminTwoFactorSetupIntro')}</p>
        <ol className='list-decimal space-y-1 pl-5'>
          <li>{t('ui.settings.adminTwoFactorSetupChoose')}</li>
          <li>{t('ui.settings.adminTwoFactorSetupVerify')}</li>
          <li>{t('ui.settings.adminTwoFactorSetupRecovery')}</li>
        </ol>
        <p>{t('ui.settings.adminTwoFactorSetupOthers')}</p>
        <p>{t('ui.settings.adminTwoFactorSetupChanges')}</p>
      </div>
      <div className='space-y-4'>
        <AdminFlagSelect
          id='admin-two-factor-enabled'
          label={t('ui.settings.adminTwoFactorEnabled')}
          value={enabled || '0'}
          onChange={(value) => onChange(ADMIN_TWO_FACTOR_ENABLED_KEY, value)}
          disabled={disabled}
          error={enabledError}
        />
        <p className='text-sm text-slate-600'>
          {t('ui.settings.help.adminTwoFactorEnabled')}
        </p>
        <div className='space-y-2'>
          <AdminLabel htmlFor='admin-two-factor-method'>
            {t('ui.settings.adminTwoFactorMethod')}
          </AdminLabel>
          <AdminSelect
            id='admin-two-factor-method'
            value={method || 'totp'}
            onChange={(event) =>
              onChange(ADMIN_TWO_FACTOR_METHOD_KEY, event.target.value)
            }
            disabled={disabled || enabled !== '1'}
            className='w-full'
            error={methodError}
          >
            <option value='totp'>
              {t('ui.settings.adminTwoFactorMethodTotp')}
            </option>
            <option value='email'>
              {t('ui.settings.adminTwoFactorMethodEmail')}
            </option>
          </AdminSelect>
          <AdminFieldError message={methodError} />
          <p className='text-sm text-slate-600'>
            {t('ui.settings.help.adminTwoFactorMethod')}
          </p>
        </div>
      </div>
    </AdminPageSection>
  );
}
