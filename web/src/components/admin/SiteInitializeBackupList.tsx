import { AdminButton } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';

/** バックアップ 1 件（API） */
export type SiteInitializeBackup = {
  filename: string;
  absolutePath: string;
  sizeBytes: number;
  createdAt: string;
};

/** バイト数を分かりやすい表記にする */
export function formatBackupBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * 保存済みバックアップ一覧（パス表示・DL）
 */
export function SiteInitializeBackupList({
  backups,
  downloading,
  onDownload,
}: {
  backups: SiteInitializeBackup[];
  downloading: string | null;
  onDownload: (filename: string) => void;
}) {
  const { t } = useAdminI18n();

  if (backups.length === 0) {
    return (
      <p className='text-sm text-slate-500'>
        {t('ui.settings.initialize.backupsEmpty')}
      </p>
    );
  }

  return (
    <ul className='space-y-4'>
      {backups.map((item) => (
        <li
          key={item.filename}
          className='space-y-2 border-b border-slate-200 pb-4 last:border-0'
        >
          <div className='flex flex-wrap items-center gap-3'>
            <span className='font-mono text-sm text-slate-900'>
              {item.filename}
            </span>
            <AdminButton
              variant='secondary'
              disabled={downloading === item.filename}
              onClick={() => onDownload(item.filename)}
            >
              {t('ui.settings.initialize.download')}
            </AdminButton>
          </div>
          <p className='text-sm text-slate-600'>
            {t('ui.settings.initialize.sizeLabel')}:{' '}
            {formatBackupBytes(item.sizeBytes)}
            {' · '}
            {t('ui.settings.initialize.createdLabel')}: {item.createdAt}
          </p>
          <div className='space-y-1'>
            <p className='text-sm font-semibold text-slate-800'>
              {t('ui.settings.initialize.pathLabel')}
            </p>
            <code className='block break-all rounded bg-slate-100 p-2 text-xs text-slate-800'>
              {item.absolutePath}
            </code>
            <p className='text-sm text-slate-500'>
              {t('ui.settings.initialize.pathHint')}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
