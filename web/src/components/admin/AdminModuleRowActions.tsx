import { AdminButton } from '@/components/admin/ui';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import type { AdminModuleActionFlags } from '@/lib/adminModuleUi';

/** モジュール 1 行のアクションボタン */
export function AdminModuleRowActions({
  keyLabel,
  flags,
  busy,
  actionsLocked,
  t,
  onInstall,
  onEnable,
  onDisable,
  onUninstall,
}: {
  keyLabel: string;
  flags: AdminModuleActionFlags;
  busy: boolean;
  actionsLocked: boolean;
  t: AdminTranslateFn;
  onInstall: (key: string) => void;
  onEnable: (key: string) => void;
  onDisable: (key: string) => void;
  onUninstall: (key: string) => void;
}) {
  const disabled = busy || actionsLocked;

  return (
    <div className='flex flex-wrap gap-2'>
      {flags.canInstall ? (
        <AdminButton
          variant='secondary'
          disabled={disabled}
          onClick={() => onInstall(keyLabel)}
        >
          {t('ui.modules.actionInstall')}
        </AdminButton>
      ) : null}
      {flags.canEnable ? (
        <AdminButton disabled={disabled} onClick={() => onEnable(keyLabel)}>
          {t('ui.modules.actionEnable')}
        </AdminButton>
      ) : null}
      {flags.canDisable ? (
        <AdminButton
          variant='secondary'
          disabled={disabled}
          onClick={() => onDisable(keyLabel)}
        >
          {t('ui.modules.actionDisable')}
        </AdminButton>
      ) : null}
      {flags.canUninstall ? (
        <AdminButton
          variant='danger'
          disabled={disabled}
          onClick={() => onUninstall(keyLabel)}
        >
          {t('ui.modules.actionUninstall')}
        </AdminButton>
      ) : null}
    </div>
  );
}
