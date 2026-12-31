/**
 * テーマ取込 CLI のプレフィックス付き 1 行メタ
 */
import type { ExtractedThemeTopSection } from './extract-theme-top-sections';

/** lint violation 行 */
export const THEME_IMPORT_VIOLATION_PREFIX = 'SHOCOTTE_VIOLATION:';

/** 取込成功時の警告行（サイトは落とさない） */
export const THEME_IMPORT_WARNING_PREFIX = 'SHOCOTTE_WARNING:';

/** TOP セクション列（取込成功時） */
export const THEME_IMPORT_TOP_SECTIONS_PREFIX = 'SHOCOTTE_TOP_SECTIONS:';

/**
 * 警告を CLI 1 行にする
 *
 * @param payload 警告コードと表示用フィールド
 */
export function themeImportWarningLine(
  payload: Record<string, string>,
): string {
  return `${THEME_IMPORT_WARNING_PREFIX}${JSON.stringify(payload)}`;
}

/**
 * TOP セクション列を CLI 1 行にする
 *
 * @param sections 抽出結果
 */
export function themeImportTopSectionsLine(
  sections: ExtractedThemeTopSection[],
): string {
  return `${THEME_IMPORT_TOP_SECTIONS_PREFIX}${JSON.stringify(sections)}`;
}
