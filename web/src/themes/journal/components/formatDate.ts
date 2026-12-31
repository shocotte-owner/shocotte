import {
  formatPublishedDate as formatPublishedDateBase,
  type ResolvePublishedDatePatternOptions,
} from '@/lib/formatPublishedDate';

/**
 * journal の記事公開日整形
 *
 * 上書きは渡さず、公開同梱辞書と locale に従う。
 *
 * @param iso API の ISO 日時
 * @param locale 公開サイトの locale
 * @param options 公開フォールバック／主言語
 */
export function formatPublishedDate(
  iso: string | null | undefined,
  locale: string,
  options?: ResolvePublishedDatePatternOptions,
): string {
  return formatPublishedDateBase(iso, undefined, locale, options);
}
