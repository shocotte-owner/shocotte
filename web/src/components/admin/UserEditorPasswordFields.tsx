import { PasswordInputWithToggle } from '@/components/PasswordInputWithToggle';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { UserFormState } from '@/hooks/useUsersPageState';

/** 管理向けパスワード欄（表示トグル付き） */
function AdminPasswordField({
  id,
  value,
  onChange,
  placeholder,
  required,
  minLength,
  autoComplete,
  error,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  autoComplete?: string;
  error?: string;
}) {
  const { t } = useAdminI18n();
  const hasError = Boolean(error);

  return (
    <PasswordInputWithToggle
      id={id}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      required={required}
      minLength={minLength}
      autoComplete={autoComplete}
      ariaInvalid={hasError}
      labelShow={t('ui.common.passwordShow')}
      labelHide={t('ui.common.passwordHide')}
      className={`w-full rounded border bg-slate-50 p-2 pr-10 text-sm disabled:opacity-50 ${hasError ? 'border-red-500' : 'border-slate-300'}`}
    />
  );
}

/** 編集時のパスワード変更欄 */
export function UserEditPasswordFields({
  form,
  set,
  fieldErrors,
  passwordEditable,
}: {
  form: UserFormState;
  set: <K extends keyof UserFormState>(key: K, v: UserFormState[K]) => void;
  fieldErrors: Record<string, string>;
  passwordEditable: boolean;
}) {
  const { t } = useAdminI18n();

  if (!passwordEditable) {
    return (
      <div className='rounded border border-slate-200 bg-slate-50 px-3 py-2'>
        <p className='text-sm text-slate-700'>{t('ui.users.changePassword')}</p>
        <p className='mt-1 text-xs text-slate-500'>
          {t('ui.users.superuserPasswordChangeHint')}
        </p>
      </div>
    );
  }

  return (
    <>
      <label className='flex items-center gap-2 text-sm text-slate-700'>
        <input
          type='checkbox'
          checked={form.changePassword}
          onChange={(e) => {
            const checked = e.target.checked;
            set('changePassword', checked);
            if (!checked) {
              set('password', '');
              set('passwordConfirmation', '');
            }
          }}
        />
        {t('ui.users.changePassword')}
      </label>
      {form.changePassword ? (
        <>
          <AdminPasswordField
            id='user-edit-password'
            value={form.password}
            onChange={(v) => set('password', v)}
            placeholder={t('ui.common.passwordMinLength')}
            required
            minLength={8}
            autoComplete='new-password'
            error={fieldErrors.password}
          />
          {fieldErrors.password && (
            <p className='text-sm text-red-600'>{fieldErrors.password}</p>
          )}
          <AdminPasswordField
            id='user-edit-password-confirmation'
            value={form.passwordConfirmation}
            onChange={(v) => set('passwordConfirmation', v)}
            placeholder={t('ui.users.passwordConfirmation')}
            required
            minLength={8}
            autoComplete='new-password'
            error={fieldErrors.passwordConfirmation}
          />
          {fieldErrors.passwordConfirmation && (
            <p className='text-sm text-red-600'>
              {fieldErrors.passwordConfirmation}
            </p>
          )}
        </>
      ) : null}
    </>
  );
}

/** 新規作成時のパスワード欄 */
export function UserCreatePasswordField({
  form,
  set,
  fieldErrors,
}: {
  form: UserFormState;
  set: <K extends keyof UserFormState>(key: K, v: UserFormState[K]) => void;
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();

  return (
    <>
      <AdminPasswordField
        id='user-create-password'
        value={form.password}
        onChange={(v) => set('password', v)}
        placeholder={t('ui.common.passwordMinLength')}
        required
        minLength={8}
        autoComplete='new-password'
        error={fieldErrors.password}
      />
      {fieldErrors.password && (
        <p className='text-sm text-red-600'>{fieldErrors.password}</p>
      )}
    </>
  );
}
