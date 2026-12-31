/**
 * 同一サイトの戻り先に訪問者 locale を付ける
 */
import { publicHref, type PublicHrefLocale } from '@/lib/publicHref';
import { resolveSafeSameSitePath } from '@/lib/resolveSafeSameSitePath';

/**
 * オープンリダイレクトを防いだうえで、公開 URL に locale を付ける
 *
 * @param raw    クエリの redirect など。null / 空はトップ
 * @param locale 訪問者 locale
 */
export function localizedSafePublicPath(
  raw: string | null | undefined,
  locale: PublicHrefLocale,
): string {
  return publicHref(resolveSafeSameSitePath(raw), locale);
}
