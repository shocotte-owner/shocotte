/**
 * 取り込み codegen が埋める英語プレースホルダ説明（運用者向け UI では非表示）
 */
const IMPORT_PLACEHOLDER_PATTERNS: readonly RegExp[] = [
  /theme imported from HTML parts(?: \([^)]+\))?$/i,
];

/**
 * 管理画面に表示するテーマ説明（空・プレースホルダは除外）
 *
 * @param description registry / theme.meta の説明文
 */
export function operatorVisibleThemeDescription(description: string): string {
  const trimmed = description.trim();
  if (trimmed === '') {
    return '';
  }

  return IMPORT_PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(trimmed))
    ? ''
    : trimmed;
}
