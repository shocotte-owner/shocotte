import { AdminButton, AdminPanel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';

/**
 * サイト初期化の確認・バックアップオプション・実行
 */
export function SiteInitializeForm({
  confirmed,
  backup,
  pending,
  onConfirmedChange,
  onBackupChange,
  onSubmit,
}: {
  confirmed: boolean;
  backup: boolean;
  pending: boolean;
  onConfirmedChange: (value: boolean) => void;
  onBackupChange: (value: boolean) => void;
  onSubmit: () => void;
}) {
  const { t } = useAdminI18n();

  return (
    <AdminPanel className='space-y-6'>
      <div className='space-y-3'>
        <h2 className='text-base font-semibold text-slate-900'>
          {t('ui.settings.initialize.heading')}
        </h2>
        <p className='whitespace-pre-line text-sm text-red-800'>
          {t('ui.settings.initialize.warning')}
        </p>
      </div>

      <label className='flex cursor-pointer items-start gap-3 text-sm text-slate-800'>
        <input
          type='checkbox'
          className='mt-1'
          checked={confirmed}
          disabled={pending}
          onChange={(e) => onConfirmedChange(e.target.checked)}
        />
        <span>{t('ui.settings.initialize.confirmLabel')}</span>
      </label>

      <div className='space-y-2'>
        <label className='flex cursor-pointer items-start gap-3 text-sm text-slate-800'>
          <input
            type='checkbox'
            className='mt-1'
            checked={backup}
            disabled={pending}
            onChange={(e) => onBackupChange(e.target.checked)}
          />
          <span>{t('ui.settings.initialize.backupLabel')}</span>
        </label>
        <p className='pl-7 text-sm text-slate-500'>
          {t('ui.settings.initialize.backupHint')}
        </p>
      </div>

      <AdminButton
        variant='danger'
        disabled={!confirmed || pending}
        onClick={onSubmit}
      >
        {pending
          ? t('ui.settings.initialize.submitting')
          : t('ui.settings.initialize.submit')}
      </AdminButton>
    </AdminPanel>
  );
}
