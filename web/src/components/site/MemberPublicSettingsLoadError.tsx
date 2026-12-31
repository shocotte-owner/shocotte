import { AlertBanner } from '@/components/AlertBanner';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { formAccentSubmitClass } from '@/lib/formControlClass';

/**
 * 公開設定が取れなかったときの案内と再試行
 *
 * @param onRetry 再読込
 */
export function MemberPublicSettingsLoadError({
  onRetry,
}: {
  onRetry: () => void;
}) {
  const { t } = usePublicI18n();

  return (
    <div className='mx-auto max-w-sm space-y-4'>
      <AlertBanner tone='error' message={t('ui.member.settingsLoadError')} />
      <button
        type='button'
        onClick={onRetry}
        className={`w-full ${formAccentSubmitClass} sm:w-auto`}
      >
        {t('ui.common.retry')}
      </button>
    </div>
  );
}
