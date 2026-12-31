import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminModuleUploadInput } from '@/components/admin/AdminModuleUploadInput';
import { AdminModulesTable } from '@/components/admin/AdminModulesTable';
import { AdminLoading, AdminPageSection } from '@/components/admin/ui';
import { type ModuleConfirmKind } from '@/hooks/useAdminModuleConfirm';
import { useAdminModulesPage } from '@/hooks/useAdminModulesPage';
import { match } from 'ts-pattern';

/** 確認ダイアログの表示文言 */
function moduleConfirmDialogCopy(
  kind: ModuleConfirmKind | null,
  t: (key: string) => string,
) {
  return match(kind)
    .with('installAfterUpload', () => ({
      title: t('ui.confirm.moduleInstallAfterUpload.title'),
      message: t('ui.confirm.moduleInstallAfterUpload.message'),
      confirmLabel: t('ui.confirm.moduleInstallAfterUpload.confirm'),
      tone: 'primary' as const,
    }))
    .with('disable', () => ({
      title: t('ui.confirm.moduleDisable.title'),
      message: t('ui.confirm.moduleDisable.message'),
      confirmLabel: t('ui.confirm.execute'),
      tone: 'danger' as const,
    }))
    .with('uninstall', () => ({
      title: t('ui.confirm.moduleUninstall.title'),
      message: t('ui.confirm.moduleUninstall.message'),
      confirmLabel: t('ui.confirm.execute'),
      tone: 'danger' as const,
    }))
    .with(null, () => null)
    .exhaustive();
}

/** モジュール管理の本体 */
export function AdminModulesPanel() {
  const page = useAdminModulesPage();
  const confirmCopy = moduleConfirmDialogCopy(
    page.confirm?.kind ?? null,
    page.t,
  );

  if (page.loading) {
    return <AdminLoading label={page.t('ui.common.loading')} />;
  }

  if (page.loadError) {
    return (
      <AdminPageSection>
        <AdminAlertBanner tone='error' message={page.loadError} />
      </AdminPageSection>
    );
  }

  return (
    <AdminPageSection
      actions={
        <AdminModuleUploadInput
          inputRef={page.uploadInputRef}
          disabled={page.uploading || page.actionBusyKey !== null}
          label={
            page.uploading
              ? page.t('ui.common.uploading')
              : page.t('ui.common.upload')
          }
          ariaLabel={page.t('ui.modules.uploadAria')}
          onSelect={(file) => void page.onUploadSelect(file)}
        />
      }
    >
      {page.banner ? (
        <AdminAlertBanner tone='error' message={page.banner} />
      ) : null}

      <AdminModulesTable
        rows={page.rows}
        actionBusyKey={page.actionBusyKey}
        t={page.t}
        onInstall={(key) => void page.installModule(key)}
        onEnable={(key) => void page.enableModule(key)}
        onDisable={page.requestDisable}
        onUninstall={page.requestUninstall}
      />

      {confirmCopy ? (
        <ConfirmDialog
          open={page.confirm !== null}
          title={confirmCopy.title}
          message={confirmCopy.message}
          confirmLabel={confirmCopy.confirmLabel}
          cancelLabel={page.t('ui.confirm.cancel')}
          busyLabel={page.t('ui.confirm.processing')}
          tone={confirmCopy.tone}
          busy={page.confirmBusy}
          onConfirm={() => void page.onConfirmDialog()}
          onCancel={page.cancelConfirm}
        />
      ) : null}
    </AdminPageSection>
  );
}
