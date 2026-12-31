import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import {
  type FooterColumnDraft,
  hasFooterLocaleContent,
} from '@/lib/footerSettingsTranslatable';

/**
 * 公開フッター translatable の locale 別入力状況
 */
export function FooterSettingsTranslatableSummary({
  descriptionMap,
  copyrightMap,
  columnDrafts,
}: {
  descriptionMap: Record<string, string>;
  copyrightMap: Record<string, string>;
  columnDrafts: FooterColumnDraft[];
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
        const filled = hasFooterLocaleContent(
          descriptionMap,
          copyrightMap,
          columnDrafts,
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
