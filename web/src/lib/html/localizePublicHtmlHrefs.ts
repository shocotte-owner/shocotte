/**
 * 公開本文 HTML の同一サイト <a href> に訪問者 locale を付ける
 */
import { publicHref, type PublicHrefLocale } from '@/lib/publicHref';

/**
 * サニタイズ済み HTML のアンカー href だけ publicHref で付与する
 *
 * /storage・外部・既付与・管理は publicHref 側でそのまま返す
 *
 * @param html   サニタイズ済み HTML
 * @param locale 訪問者 locale
 */
export function localizePublicHtmlHrefs(
  html: string,
  locale: PublicHrefLocale,
): string {
  if (html === '' || locale.i18nEnabled === false || !html.includes('href')) {
    return html;
  }

  return html.replace(/<a\b([^>]*)>/gi, (match, rawAttrs: string) => {
    const hrefMatch = /\bhref\s*=\s*(['"])(.*?)\1/i.exec(rawAttrs);
    if (!hrefMatch) {
      return match;
    }

    const original = hrefMatch[2] ?? '';
    const next = publicHref(original, locale);
    if (next === original) {
      return match;
    }

    const newAttrs = rawAttrs.replace(
      /\bhref\s*=\s*(['"])(.*?)\1/i,
      (_full, quote: string) => `href=${quote}${next}${quote}`,
    );

    return `<a${newAttrs}>`;
  });
}
