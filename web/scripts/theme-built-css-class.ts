/**
 * 正規表現用にリテラルをエスケープする
 *
 * @param value リテラル
 */
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * 生成 CSS 上のセレクタと比較する形へエスケープする
 *
 * md:flex は md\:flex、任意値の記号もバックスラッシュを付ける
 *
 * @param className class トークン
 */
export function escapeTailwindClassForCss(className: string): string {
  return className.replace(/([^a-zA-Z0-9_-])/g, '\\$1');
}

/**
 * Tailwind のバリアント用マーカーか（単独ではユーティリティ CSS を出さない）
 *
 * `group` / `peer` と名前付き `group/name` / `peer/name`
 *
 * @param className class トークン
 */
export function isTailwindVariantMarkerClass(className: string): boolean {
  return (
    className === 'group' ||
    className === 'peer' ||
    className.startsWith('group/') ||
    className.startsWith('peer/')
  );
}

/**
 * 生成 CSS に class セレクタがあるか
 *
 * バリアントは .hover\:underline:hover、aria は属性セレクタが直後に続く。
 * 続きの class はハイフンかバックスラッシュで区別する
 *
 * @param css 連結した .next/static/css
 * @param className class トークン
 */
export function builtCssContainsClass(css: string, className: string): boolean {
  const escaped = escapeTailwindClassForCss(className);
  const pattern = new RegExp(
    `\\.${escapeRegExp(escaped)}(?![A-Za-z0-9_\\\\-])`,
  );

  return pattern.test(css);
}
