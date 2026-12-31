import { useAdminI18n } from '@/hooks/useAdminI18n';
import { AdminButton, AdminButtonLink, adminButtonClass } from './ui';

/** 編集フォームの表示モード */
export type AdminFormMode = 'edit' | 'preview';

const actionButtonClass = 'w-full sm:w-auto';

/** 編集フォーム上部アクション（左端に戻る、右端に保存。プレビュー時は保存相当のスペーサ） */
export function AdminEditFormActions({
  mode,
  formId,
  saving,
  backHref,
}: {
  mode: AdminFormMode;
  formId: string;
  saving: boolean;
  /** 一覧などへ戻るパス（`/admin/...` 正規形） */
  backHref: string;
}) {
  const { t } = useAdminI18n();

  const backButton = (
    <AdminButtonLink
      href={backHref}
      variant='secondary'
      className={actionButtonClass}
    >
      {t('ui.common.back')}
    </AdminButtonLink>
  );

  const saveControl =
    mode === 'edit' ? (
      <AdminButton
        type='submit'
        form={formId}
        disabled={saving}
        className={actionButtonClass}
      >
        {saving ? t('ui.common.saving') : t('ui.common.save')}
      </AdminButton>
    ) : (
      <span
        className={adminButtonClass(
          'primary',
          `invisible pointer-events-none select-none ${actionButtonClass}`,
        )}
        aria-hidden
      >
        {t('ui.common.save')}
      </span>
    );

  return (
    <div className='mb-4 flex w-full flex-col gap-2 sm:mb-5 sm:flex-row sm:items-center sm:justify-between'>
      {backButton}
      {saveControl}
    </div>
  );
}

/** 編集 / プレビュー切替（SettingsSubNav と同様の pill） */
export function AdminEditPreviewToggle({
  mode,
  onModeChange,
}: {
  mode: AdminFormMode;
  onModeChange: (mode: AdminFormMode) => void;
}) {
  const { t } = useAdminI18n();

  return (
    <nav
      className='mb-4 flex flex-wrap gap-2 border-b border-slate-200 pb-4 text-sm'
      aria-label={t('ui.preview.modeToggleAria')}
    >
      <button
        type='button'
        onClick={() => onModeChange('edit')}
        className={
          mode === 'edit'
            ? 'rounded border border-slate-300 bg-slate-200 px-3 py-1.5 font-semibold text-slate-900'
            : 'rounded px-3 py-1.5 text-slate-600 hover:bg-slate-100'
        }
      >
        {t('ui.common.edit')}
      </button>
      <button
        type='button'
        onClick={() => onModeChange('preview')}
        className={
          mode === 'preview'
            ? 'rounded border border-slate-300 bg-slate-200 px-3 py-1.5 font-semibold text-slate-900'
            : 'rounded px-3 py-1.5 text-slate-600 hover:bg-slate-100'
        }
      >
        {t('ui.common.preview')}
      </button>
    </nav>
  );
}
