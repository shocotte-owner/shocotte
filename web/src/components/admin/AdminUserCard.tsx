import { useAdminI18n } from '@/hooks/useAdminI18n';
import { translateAdminEnum } from '@/lib/adminI18nHelpers';
import type { AuthUser } from '@/lib/types';
import { userDisplayName } from '@/lib/userDisplayName';

/** サイドバー下部のユーザー情報 */
export function AdminUserCard({
  user,
  productVersion,
  onLogout,
}: {
  user: AuthUser;
  productVersion: string;
  onLogout: () => void;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='rounded border border-slate-300 bg-slate-50 p-3'>
      <p className='text-sm font-semibold text-slate-900'>
        {userDisplayName(user.name, user.email)}
      </p>
      <p className='mt-1 text-xs text-slate-500'>
        {translateAdminEnum(t, 'roles', user.role)}
      </p>
      <p className='mt-2 text-xs text-slate-500'>
        {t('ui.shell.productVersion', { version: productVersion })}
      </p>
      <button
        type='button'
        data-testid='admin-logout'
        onClick={onLogout}
        className='mt-3 text-xs text-slate-600 hover:text-slate-900 hover:underline'
      >
        {t('ui.common.logout')}
      </button>
    </div>
  );
}
