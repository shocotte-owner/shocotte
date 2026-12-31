import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { ThemeReflectStatus } from '@/lib/themeReflectApi';

/** 反映中バナー */
function ThemeReflectRunningBanner({ message }: { message: string }) {
  return (
    <div
      className='rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900'
      role='status'
    >
      {message}
    </div>
  );
}

/** 反映失敗バナー */
function ThemeReflectFailedBanner({
  hint,
  message,
}: {
  hint: string;
  message: string;
}) {
  return (
    <div
      className='rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900'
      role='alert'
    >
      <p>{hint}</p>
      <p className='mt-1'>{message}</p>
    </div>
  );
}

/**
 * テーマ反映の進行・失敗バナー（成功は AdminFlash を使う）
 */
export function ThemeReflectBanner({
  status,
}: {
  /** 反映状態（null のとき非表示） */
  status: ThemeReflectStatus | null;
}) {
  const { t } = useAdminI18n();

  if (
    status === null ||
    status.phase === 'idle' ||
    status.phase === 'success'
  ) {
    return null;
  }

  if (status.phase === 'running') {
    return (
      <ThemeReflectRunningBanner
        message={
          status.operatorMessage || t('ui.settings.themeReflect.running')
        }
      />
    );
  }

  return (
    <ThemeReflectFailedBanner
      hint={t('ui.settings.themeReflect.bannerFailedHint')}
      message={
        status.operatorMessage || t('ui.settings.themeReflect.failedBuild')
      }
    />
  );
}
