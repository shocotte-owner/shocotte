/**
 * 部品 HTML の href を JSX 式にする
 */
import { isSameSitePublicPath } from '@/lib/publicHref';

/**
 * 静的な同一サイト href を publicHref 式にする
 *
 * @param value 無印 href
 */
export function formatLocalizedStaticHrefAttribute(value: string): string {
  return `href={publicHref(${JSON.stringify(value)}, publicI18n)}`;
}

/**
 * 要素の静的 href を locale 付き式にするか
 *
 * @param tagName 要素名
 * @param attrName 属性名
 * @param attrValue 属性値
 */
export function shouldLocalizeStaticHref(
  tagName: string,
  attrName: string,
  attrValue: string,
): boolean {
  return (
    attrName === 'href' && tagName === 'a' && isSameSitePublicPath(attrValue)
  );
}
