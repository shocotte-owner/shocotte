/**
 * 取込 nav list-map のカレント（aria-current）配線
 */

/**
 * nav テンプレの a を SiteNavCurrentAnchor にし、静的 aria-current を落とす
 *
 * @param itemLines テンプレ 1 件の JSX 行
 */
export function rewriteNavTemplateCurrentAnchors(
  itemLines: string[],
): string[] {
  if (itemLines.length === 0) {
    return itemLines;
  }

  const withoutStaticCurrent = itemLines
    .join('\n')
    .replace(/\s+aria-current="[^"]*"/g, '');
  const withOpening = withoutStaticCurrent.replace(
    /<a(?=[\s>])/,
    '<SiteNavCurrentAnchor',
  );
  const rewritten = withOpening.replace('</a>', '</SiteNavCurrentAnchor>');

  return rewritten.split('\n');
}
