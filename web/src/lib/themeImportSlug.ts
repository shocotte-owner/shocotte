/**
 * テーマ取込 slug の検証（管理 UI・CLI 共通）
 */

/** テーマ識別子に使えない名前 */
export const THEME_IMPORT_RESERVED_SLUGS = new Set(['_shared']);

const THEME_SLUG_PATTERN = /^[a-z][a-z0-9-]*$/;

/**
 * テーマ import 用 slug を検証する
 *
 * @param slug テーマ slug
 */
export function assertValidThemeImportSlug(slug: string): void {
  const trimmed = slug.trim();
  if (trimmed === '') {
    throw new Error('Theme slug must not be empty');
  }

  if (THEME_IMPORT_RESERVED_SLUGS.has(trimmed)) {
    throw new Error(`Theme slug "${trimmed}" is reserved`);
  }

  if (!THEME_SLUG_PATTERN.test(trimmed)) {
    throw new Error(
      `Theme slug "${trimmed}" is invalid (use lowercase letters, digits, and hyphens; must start with a letter)`,
    );
  }
}
