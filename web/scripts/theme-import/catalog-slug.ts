/**
 * テーマ slug から PascalCase 識別子を作る
 */

/**
 * slug を PascalCase にする（空なら Theme）
 *
 * @param slug テーマ slug
 */
export function pascalCaseFromSlug(slug: string): string {
  const base = slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join('');

  return base || 'Theme';
}
