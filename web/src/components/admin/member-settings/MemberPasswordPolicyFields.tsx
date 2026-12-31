import { AdminFlagSelect } from '@/components/admin/AdminFlagSelect';
import { AdminFieldError, AdminInput, AdminLabel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { settingFieldError } from '@/lib/validationErrors';
import {
  MEMBER_PASSWORD_MIN_LENGTH_KEY,
  MEMBER_PASSWORD_REQUIRE_LETTER_KEY,
  MEMBER_PASSWORD_REQUIRE_NUMBER_KEY,
  MEMBER_PASSWORD_REQUIRE_SYMBOL_KEY,
} from './memberSettingKeys';

/** 会員パスワード方針の設定欄 */
export function MemberPasswordPolicyFields({
  memberEnabled,
  passwordMinLength,
  requireLetter,
  requireNumber,
  requireSymbol,
  onChange,
  disabled,
  fieldErrors,
}: {
  memberEnabled: string;
  passwordMinLength: string;
  requireLetter: string;
  requireNumber: string;
  requireSymbol: string;
  onChange: (key: string, value: string) => void;
  disabled?: boolean;
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();
  const memberFieldsDisabled = disabled || memberEnabled !== '1';

  return (
    <div className='space-y-4 border-t border-slate-200 pt-4'>
      <div>
        <AdminLabel htmlFor='member-password-min-length'>
          {t('ui.settings.memberPasswordMinLength')}
        </AdminLabel>
        <AdminInput
          id='member-password-min-length'
          type='number'
          min={6}
          max={128}
          value={passwordMinLength}
          onChange={(e) =>
            onChange(MEMBER_PASSWORD_MIN_LENGTH_KEY, e.target.value)
          }
          disabled={memberFieldsDisabled}
          className='mt-2 w-full'
        />
        <p className='mt-1 text-sm text-slate-500'>
          {t('ui.settings.memberPasswordMinLengthHint')}
        </p>
        <AdminFieldError
          message={settingFieldError(
            fieldErrors,
            MEMBER_PASSWORD_MIN_LENGTH_KEY,
          )}
        />
      </div>
      <AdminFlagSelect
        id='member-password-require-letter'
        label={t('ui.settings.memberPasswordRequireLetter')}
        value={requireLetter}
        onChange={(v) => onChange(MEMBER_PASSWORD_REQUIRE_LETTER_KEY, v)}
        disabled={memberFieldsDisabled}
        error={settingFieldError(
          fieldErrors,
          MEMBER_PASSWORD_REQUIRE_LETTER_KEY,
        )}
      />
      <AdminFlagSelect
        id='member-password-require-number'
        label={t('ui.settings.memberPasswordRequireNumber')}
        value={requireNumber}
        onChange={(v) => onChange(MEMBER_PASSWORD_REQUIRE_NUMBER_KEY, v)}
        disabled={memberFieldsDisabled}
        error={settingFieldError(
          fieldErrors,
          MEMBER_PASSWORD_REQUIRE_NUMBER_KEY,
        )}
      />
      <AdminFlagSelect
        id='member-password-require-symbol'
        label={t('ui.settings.memberPasswordRequireSymbol')}
        value={requireSymbol}
        onChange={(v) => onChange(MEMBER_PASSWORD_REQUIRE_SYMBOL_KEY, v)}
        disabled={memberFieldsDisabled}
        error={settingFieldError(
          fieldErrors,
          MEMBER_PASSWORD_REQUIRE_SYMBOL_KEY,
        )}
      />
    </div>
  );
}
