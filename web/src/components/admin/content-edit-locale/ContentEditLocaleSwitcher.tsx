import { AdminSelect } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';

/**
 * 公開コンテンツの編集言語スイッチャー（Admin locale とは別）
 *
 * 公開多言語 OFF、または locale が 1 件のときは何も描画しない
 */
export function ContentEditLocaleSwitcher({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { t } = useAdminI18n();
  const { loading, showSwitcher, editLocale, setEditLocale, availableLocales } =
    useContentEditLocale();

  if (!showSwitcher || (loading && availableLocales.length < 2)) {
    return null;
  }

  const select = (
    <AdminSelect
      value={editLocale}
      disabled={loading}
      onChange={(e) => setEditLocale(e.target.value)}
      className={
        compact ? 'min-w-24 text-xs sm:min-w-32' : 'mt-1 w-full text-xs'
      }
      aria-label={t('ui.common.contentEditLanguage')}
      data-testid='content-edit-locale-switcher'
    >
      {availableLocales.map((opt) => (
        <option key={opt.code} value={opt.code}>
          {opt.label}
        </option>
      ))}
    </AdminSelect>
  );

  if (compact) {
    return (
      <div className='flex items-center gap-2'>
        <span className='hidden shrink-0 text-xs text-slate-500 sm:inline'>
          {t('ui.common.contentEditLanguage')}
        </span>
        {select}
      </div>
    );
  }

  return (
    <div className='mt-3'>
      <span className='text-xs font-semibold text-slate-900'>
        {t('ui.common.contentEditLanguage')}
      </span>
      {select}
    </div>
  );
}
