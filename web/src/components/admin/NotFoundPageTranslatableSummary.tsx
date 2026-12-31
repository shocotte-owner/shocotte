import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import { NOT_FOUND_PAGE_TRANSLATABLE_WIRE_KEYS } from '@/lib/notFoundPageSettings';
import { hasTranslatableLocaleContent } from '@/lib/translatableContent';
import type { TranslatableFieldMaps } from '@/lib/types';

/**
 * 404 専用ページ translatable の locale 別入力状況（クリックで編集言語を切替）
 */
export function NotFoundPageTranslatableSummary({
  maps,
}: {
  maps: TranslatableFieldMaps;
}) {
  const { t } = useAdminI18n();
  const { showSwitcher, availableLocales, editLocale, setEditLocale } =
    useContentEditLocale();

  if (!showSwitcher) {
    return null;
  }

  return (
    <div className='flex flex-wrap items-center gap-2 text-xs text-slate-600'>
      <span className='font-semibold text-slate-700'>
        {t('ui.forms.contentLocaleSummary')}
      </span>
      {availableLocales.map((opt) => {
        const filled = hasTranslatableLocaleContent(
          maps,
          NOT_FOUND_PAGE_TRANSLATABLE_WIRE_KEYS,
          opt.code,
        );
        const isActive = opt.code === editLocale;

        return (
          <button
            key={opt.code}
            type='button'
            className={`rounded border px-2 py-0.5 transition-colors ${
              isActive
                ? 'border-slate-800 bg-slate-800 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
            }`}
            onClick={() => setEditLocale(opt.code)}
          >
            {opt.label}{' '}
            {filled
              ? t('ui.forms.contentLocaleStatusFilled')
              : t('ui.forms.contentLocaleStatusEmpty')}
          </button>
        );
      })}
    </div>
  );
}
