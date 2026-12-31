/** 取り込み結果のメッセージ・ログ表示 */
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { themeImportFallbackPageLabel } from '@/lib/themeImportFallbackPages';

/** 取り込み結果フィードバック */
export function ThemeImportFeedback({
  message,
  error,
  violations,
  warnings,
  fallbackPages,
  output,
}: {
  message: string | null;
  error: string | null;
  violations: string[];
  warnings: string[];
  fallbackPages: string[];
  output: string | null;
}) {
  const { t } = useAdminI18n();

  return (
    <>
      {message ? <p className='text-sm text-emerald-700'>{message}</p> : null}
      {error ? <p className='text-sm text-red-600'>{error}</p> : null}
      {fallbackPages.length > 0 ? (
        <div
          className='rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900'
          data-testid='theme-import-fallback-pages'
          role='status'
        >
          <p className='font-medium'>
            {t('ui.settings.themeImport.fallbackPages.title')}
          </p>
          <p className='mt-1 text-amber-800'>
            {t('ui.settings.themeImport.fallbackPages.description')}
          </p>
          <ul className='mt-2 list-disc space-y-1 pl-5'>
            {fallbackPages.map((pageKey) => (
              <li key={pageKey}>{themeImportFallbackPageLabel(pageKey, t)}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {warnings.length > 0 ? (
        <div
          className='rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900'
          data-testid='theme-import-warnings'
          role='status'
        >
          <p className='font-medium'>
            {t('ui.settings.themeImport.warnings.title')}
          </p>
          <p className='mt-1 text-amber-800'>
            {t('ui.settings.themeImport.warnings.description')}
          </p>
          <ul className='mt-2 list-disc space-y-1 pl-5'>
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {violations.length > 0 ? (
        <ul className='list-disc space-y-1 pl-5 text-sm text-red-600'>
          {violations.map((violation) => (
            <li key={violation}>{violation}</li>
          ))}
        </ul>
      ) : null}
      {output ? (
        <pre className='max-h-48 overflow-auto rounded bg-slate-950 p-3 text-xs text-slate-100 whitespace-pre-wrap'>
          {output}
        </pre>
      ) : null}
    </>
  );
}
