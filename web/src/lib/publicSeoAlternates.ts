/**
 * 公開 SEO の canonical / hreflang（無印 path + 訪問者 locale）
 */
import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import { withLocalePrefix } from '@/lib/publicLocalePath';

/** i18n OFF 時の既定（テスト・後方互換） */
export const DEFAULT_PUBLIC_I18N_FOR_SEO: PublicI18nPayload = {
  locale: 'ja',
  i18nEnabled: false,
  primaryLocale: 'ja',
  fallbackLocale: 'ja',
  availableLocales: [{ code: 'ja', label: '日本語' }],
};

/**
 * 無印 pathname を正規化する
 *
 * @param barePath 保存 path（例: /about, /articles/foo）
 */
function normalizeBarePath(barePath: string): string {
  const trimmed = barePath.trim();
  return trimmed === '' ? '/' : trimmed;
}

/**
 * locale ごとの公開 path を列挙する（主言語は無印）
 *
 * @param barePath 無印 pathname
 * @param i18n     公開 i18n
 */
export function expandPublicSeoPaths(
  barePath: string,
  i18n: PublicI18nPayload,
): string[] {
  const path = normalizeBarePath(barePath);
  if (!i18n.i18nEnabled || i18n.availableLocales.length <= 1) {
    return [path];
  }

  return i18n.availableLocales.map((item) =>
    withLocalePrefix(path, item.code, i18n.primaryLocale),
  );
}

/**
 * canonical と hreflang 用 alternates を組み立てる
 *
 * @param barePath 無印 pathname（query なし）
 * @param i18n     公開 i18n
 */
export function buildPublicSeoAlternates(
  barePath: string,
  i18n: PublicI18nPayload,
): { canonical: string; languages?: Record<string, string> } {
  const path = normalizeBarePath(barePath);
  const canonical = withLocalePrefix(path, i18n.locale, i18n.primaryLocale);

  if (!i18n.i18nEnabled || i18n.availableLocales.length <= 1) {
    return { canonical };
  }

  const languages: Record<string, string> = {};
  for (const item of i18n.availableLocales) {
    languages[item.code] = withLocalePrefix(
      path,
      item.code,
      i18n.primaryLocale,
    );
  }

  languages['x-default'] = withLocalePrefix(
    path,
    i18n.primaryLocale,
    i18n.primaryLocale,
  );

  return { canonical, languages };
}

/**
 * path に一覧 page を付ける
 *
 * @param path  locale 展開済み path
 * @param page  2 以上の一覧ページ
 */
function listPagePath(path: string, page: number): string {
  return `${path}?page=${page}`;
}

/**
 * 一覧の 2 ページ目以降だけ canonical と hreflang に page を付ける
 *
 * 未指定と 1 はクエリ無し。先頭以外の一覧が先頭と同じ正規 URL を指さない
 *
 * @param seo  locale 展開済みの alternates
 * @param page 一覧ページ
 */
export function applyPublicListPageToSeo(
  seo: { canonical: string; languages?: Record<string, string> },
  page?: number,
): { canonical: string; languages?: Record<string, string> } {
  if (page === undefined || !Number.isInteger(page) || page < 2) {
    return seo;
  }

  if (seo.languages === undefined) {
    return { canonical: listPagePath(seo.canonical, page) };
  }

  const languages: Record<string, string> = {};
  for (const [code, href] of Object.entries(seo.languages)) {
    languages[code] = listPagePath(href, page);
  }

  return { canonical: listPagePath(seo.canonical, page), languages };
}
