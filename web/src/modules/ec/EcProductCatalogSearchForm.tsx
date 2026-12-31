import { withListQuery } from '@/lib/pagination';
import { publicHref, type PublicHrefLocale } from '@/lib/publicHref';
import type { PublicTranslateFn } from '@/lib/publicI18nHelpers';

/**
 * 公開ショップ一覧の検索フォーム（GET）
 *
 * @param q 現在の検索語
 * @param publicI18n 公開 i18n
 * @param t 翻訳
 */
export function EcProductCatalogSearchForm({
  q,
  publicI18n,
  t,
}: {
  q: string | null;
  publicI18n: PublicHrefLocale;
  t: PublicTranslateFn;
}) {
  return (
    <form
      method='get'
      action={publicHref('/shop', publicI18n)}
      className='flex w-full flex-col gap-2 sm:flex-row sm:items-end'
      role='search'
    >
      <div className='min-w-0 flex-1'>
        <label
          htmlFor='shop-catalog-q'
          className='mb-1 block text-sm text-muted'
        >
          {t('ui.ec.catalogSearchLabel')}
        </label>
        <input
          id='shop-catalog-q'
          name='q'
          type='search'
          defaultValue={q ?? ''}
          placeholder={t('ui.ec.catalogSearchPlaceholder')}
          className='w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground'
          autoComplete='off'
        />
      </div>
      <button
        type='submit'
        className='inline-flex min-h-10 w-full items-center justify-center rounded bg-accent px-4 text-sm font-medium text-white sm:w-auto'
      >
        {t('ui.ec.catalogSearchSubmit')}
      </button>
    </form>
  );
}

/**
 * 検索語付きの公開ショップ一覧 path（ページャ用）
 *
 * @param q 検索語
 */
export function shopCatalogListPath(q: string | null): string {
  return withListQuery('/shop', { q: q ?? undefined });
}
