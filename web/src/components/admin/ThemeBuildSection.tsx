import { AdminButton } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { apiMutate } from '@/lib/browserClient';
import type { ThemeReflectStatus } from '@/lib/themeReflectApi';
import { useState, useTransition } from 'react';

/**
 * 障害復旧用の手動テーマ反映
 */
export function ThemeBuildSection({
  disabled,
  reflecting,
  onReflectStarted,
}: {
  /** 親フォーム保存中などで無効化 */
  disabled?: boolean;
  /** バックグラウンド反映中 */
  reflecting?: boolean;
  /** 反映開始後に状態を再取得する */
  onReflectStarted?: () => void;
}) {
  const { t } = useAdminI18n();
  const [message, setMessage] = useState<string | null>(null);
  const [output, setOutput] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const busy = pending || reflecting;

  /** 手動反映 API を実行する */
  function runBuild() {
    if (busy || disabled) {
      return;
    }

    setMessage(null);
    setOutput(null);
    setError(null);

    startTransition(async () => {
      try {
        const result = await apiMutate<ThemeReflectStatus>(
          'POST',
          '/admin/settings/theme-build',
        );

        if (!result) {
          setError(t('ui.errors.processFailed'));
          return;
        }

        onReflectStarted?.();

        if (result.phase === 'running') {
          return;
        }

        if (result.phase === 'failed') {
          setOutput(result.output || null);
          setError(
            result.operatorMessage || t('ui.settings.themeBuild.failed'),
          );
        }
      } catch (err) {
        const state = getApiErrorState(err, t);
        setError(state.banner || t('ui.errors.processFailed'));
      }
    });
  }

  return (
    <div className='flex flex-col gap-4 rounded-lg border border-slate-200 p-4 md:p-5'>
      <div>
        <h3 className='text-sm font-semibold text-slate-900'>
          {t('ui.settings.themeBuild.title')}
        </h3>
        <p className='mt-1 text-sm text-slate-500'>
          {t('ui.settings.themeBuild.description')}
        </p>
      </div>

      <div className='flex flex-col gap-3'>
        <AdminButton
          type='button'
          variant='secondary'
          disabled={disabled || busy}
          onClick={runBuild}
        >
          {busy
            ? t('ui.settings.themeBuild.running')
            : t('ui.settings.themeBuild.run')}
        </AdminButton>

        {message ? <p className='text-sm text-emerald-700'>{message}</p> : null}
        {error ? <p className='text-sm text-red-600'>{error}</p> : null}
        {output ? (
          <pre className='max-h-48 overflow-auto rounded bg-slate-950 p-3 text-xs text-slate-100 whitespace-pre-wrap'>
            {output}
          </pre>
        ) : null}
      </div>
    </div>
  );
}
