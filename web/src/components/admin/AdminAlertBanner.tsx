import { AlertBanner, type AlertTone } from '@/components/AlertBanner';
import { useAdminI18n } from '@/hooks/useAdminI18n';

/**
 * 管理画面内共通のアラートバナー。
 * 共通部品 AlertBanner に admin ロケールのラベルを注入するラッパー。
 * admin 側はこれを使い、公開側は AlertBanner を直接使う。
 */
export function AdminAlertBanner({
  tone,
  message,
  onDismiss,
  detail,
}: {
  tone: AlertTone;
  message: string;
  onDismiss?: () => void;
  detail?: string;
}) {
  const { t } = useAdminI18n();

  return (
    <AlertBanner
      tone={tone}
      message={message}
      onDismiss={onDismiss}
      detail={detail}
      labels={{
        success: t('ui.common.success'),
        error: t('ui.common.error'),
      }}
      dismissLabel={t('ui.common.close')}
    />
  );
}
