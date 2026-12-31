import { AdminModuleRowActions } from '@/components/admin/AdminModuleRowActions';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import {
  adminModuleActionFlags,
  adminModuleStatusLabel,
} from '@/lib/adminModuleUi';
import type { AdminModuleWire } from '@/lib/types';

/** モジュール一覧テーブル */
export function AdminModulesTable({
  rows,
  actionBusyKey,
  onInstall,
  onEnable,
  onDisable,
  onUninstall,
  t,
}: {
  rows: AdminModuleWire[];
  actionBusyKey: string | null;
  onInstall: (key: string) => void;
  onEnable: (key: string) => void;
  onDisable: (key: string) => void;
  onUninstall: (key: string) => void;
  t: AdminTranslateFn;
}) {
  if (rows.length === 0) {
    return (
      <p className='text-sm text-slate-600' data-testid='admin-modules-empty'>
        {t('ui.modules.empty')}
      </p>
    );
  }

  const actionsLocked = actionBusyKey !== null;

  return (
    <div className='overflow-x-auto'>
      <table
        className='min-w-full text-left text-sm'
        data-testid='admin-modules-table'
      >
        <thead className='border-b border-slate-200 text-slate-600'>
          <tr>
            <th className='px-2 py-2 font-medium'>
              {t('ui.modules.columnKey')}
            </th>
            <th className='px-2 py-2 font-medium'>
              {t('ui.modules.columnVersion')}
            </th>
            <th className='px-2 py-2 font-medium'>
              {t('ui.modules.columnBundled')}
            </th>
            <th className='px-2 py-2 font-medium'>
              {t('ui.modules.columnStatus')}
            </th>
            <th className='px-2 py-2 font-medium'>
              {t('ui.modules.columnActions')}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((entry) => (
            <tr
              key={entry.key}
              className='border-b border-slate-100'
              data-testid={`admin-module-row-${entry.key}`}
            >
              <td className='px-2 py-3 font-mono text-slate-900'>
                {entry.key}
              </td>
              <td className='px-2 py-3 text-slate-700'>
                {entry.version ?? t('ui.common.none')}
              </td>
              <td className='px-2 py-3 text-slate-700'>
                {entry.bundled
                  ? t('ui.modules.bundledYes')
                  : t('ui.modules.bundledNo')}
              </td>
              <td className='px-2 py-3 text-slate-700'>
                {adminModuleStatusLabel(entry, t)}
              </td>
              <td className='px-2 py-3'>
                <AdminModuleRowActions
                  keyLabel={entry.key}
                  flags={adminModuleActionFlags(entry)}
                  busy={actionBusyKey === entry.key}
                  actionsLocked={actionsLocked}
                  t={t}
                  onInstall={onInstall}
                  onEnable={onEnable}
                  onDisable={onDisable}
                  onUninstall={onUninstall}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
