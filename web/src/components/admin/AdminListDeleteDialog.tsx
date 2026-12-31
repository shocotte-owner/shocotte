import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useAdminI18n } from '@/hooks/useAdminI18n';

/** 管理一覧の削除確認ダイアログ */
export function AdminListDeleteDialog({
  open,
  title,
  message,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { t } = useAdminI18n();

  return (
    <ConfirmDialog
      open={open}
      title={title}
      message={message}
      confirmLabel={t('ui.common.delete')}
      busy={busy}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
