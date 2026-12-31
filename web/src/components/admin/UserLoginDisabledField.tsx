import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { UserFormState } from '@/hooks/useUsersPageState';

/** ログイン不可フラグ（編集時・操作者がスーパーユーザのときのみ） */
export function UserLoginDisabledField({
  form,
  set,
  error,
}: {
  form: UserFormState;
  set: <K extends keyof UserFormState>(key: K, v: UserFormState[K]) => void;
  error?: string;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='space-y-1'>
      <label className='flex items-start gap-2 text-sm text-slate-700'>
        <input
          type='checkbox'
          className='mt-0.5'
          checked={form.loginDisabled}
          onChange={(e) => set('loginDisabled', e.target.checked)}
          aria-invalid={Boolean(error) || undefined}
        />
        <span>
          <span className='font-medium'>{t('ui.users.loginDisabled')}</span>
          <span className='mt-0.5 block text-xs font-normal text-slate-500'>
            {t('ui.users.loginDisabledHint')}
          </span>
        </span>
      </label>
      {error ? <p className='text-sm text-red-600'>{error}</p> : null}
    </div>
  );
}
