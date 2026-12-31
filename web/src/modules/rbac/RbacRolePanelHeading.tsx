import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { RbacRole } from '@/modules/rbac/types';

/** ロールパネル見出し（名前・slug・builtin） */
export function RbacRolePanelHeading({ role }: { role: RbacRole }) {
  const { t } = useAdminI18n();

  return (
    <div className='flex flex-wrap items-baseline gap-2'>
      <h2 className='min-w-0 text-base font-semibold text-slate-900'>
        {role.name}
      </h2>
      <span className='text-xs font-normal text-slate-500'>{role.slug}</span>
      {role.isBuiltin && (
        <span className='text-xs font-normal text-slate-400'>
          {t('ui.roles.builtin')}
        </span>
      )}
    </div>
  );
}
