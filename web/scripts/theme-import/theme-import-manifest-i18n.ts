/**
 * theme.import.meta.json の i18n 検証
 *
 * meta の locale 翻訳は任意。載せた locale は製品同梱 locale のみ・非空。
 */
import type {
  ThemeImportLocaleMap,
  ThemeImportManifest,
  ThemeImportStrings,
  ThemeImportTopSections,
} from '@/lib/themeImportManifest';
import { themeImportWarningLine } from './cli-meta';
import { discoverThemeImportRequiredLocales } from './theme-import-locales';
import { isThemeImportProductUiHintText } from './theme-import-product-ui';
import { themeImportViolation } from './violation-codes';

/** meta.strings に載せてよい 1 locale 値の最大文字数（短い UI クローム） */
export const THEME_IMPORT_STRINGS_MAX_CHARS = 160;

export { themeImportProductUiJsxExpression } from './theme-import-product-ui';

/** manifest i18n lint 結果（製品文言の重複は警告のみ） */
export type ThemeImportManifestI18nLintResult = {
  violations: string[];
  warnings: string[];
};

/**
 * locale マップを検証する（載せる locale は任意。1 件以上・製品同梱 locale のみ）
 *
 * @param map locale マップ
 * @param fieldLabel エラー用フィールド名
 * @param allowedLocales 製品同梱 locale 一覧
 */
export function validateThemeImportLocaleMap(
  map: ThemeImportLocaleMap,
  fieldLabel: string,
  allowedLocales: readonly string[],
): string[] {
  const violations: string[] = [];
  const presentLocales = Object.keys(map);

  if (presentLocales.length === 0) {
    violations.push(
      themeImportViolation('i18n.no_locale', {
        fieldLabel,
      }),
    );

    return violations;
  }

  for (const locale of presentLocales) {
    if (!allowedLocales.includes(locale)) {
      violations.push(
        themeImportViolation('i18n.extra_locale', {
          fieldLabel,
          locale,
        }),
      );
      continue;
    }

    if (map[locale]?.trim() === '') {
      violations.push(
        themeImportViolation('i18n.empty_locale', {
          fieldLabel,
          locale,
        }),
      );
    }
  }

  return violations;
}

/**
 * strings 1 キー分を検証する
 *
 * @param key テーマ内キー
 * @param map locale マップ
 * @param allowedLocales 製品同梱 locale 一覧
 */
function lintThemeImportStringsEntry(
  key: string,
  map: ThemeImportLocaleMap,
  allowedLocales: readonly string[],
): ThemeImportManifestI18nLintResult {
  const fieldLabel = `strings.${key}`;
  const violations = validateThemeImportLocaleMap(
    map,
    fieldLabel,
    allowedLocales,
  );
  const warnings: string[] = [];

  for (const [locale, text] of Object.entries(map)) {
    if (text.length > THEME_IMPORT_STRINGS_MAX_CHARS) {
      violations.push(
        themeImportViolation('i18n.strings_too_long', {
          fieldLabel,
          locale,
        }),
      );
    }

    if (isThemeImportProductUiHintText(text)) {
      warnings.push(
        themeImportWarningLine({
          code: 'i18n.strings_product_ui_duplicate',
          fieldLabel,
          locale,
        }),
      );
    }
  }

  return { violations, warnings };
}

/**
 * manifest strings 全体を検証する
 *
 * @param strings manifest strings
 * @param allowedLocales 製品同梱 locale 一覧
 */
export function lintThemeImportManifestStrings(
  strings: ThemeImportStrings | undefined,
  allowedLocales: readonly string[],
): ThemeImportManifestI18nLintResult {
  if (strings === undefined) {
    return { violations: [], warnings: [] };
  }

  const violations: string[] = [];
  const warnings: string[] = [];
  for (const [key, map] of Object.entries(strings)) {
    const entry = lintThemeImportStringsEntry(key, map, allowedLocales);
    violations.push(...entry.violations);
    warnings.push(...entry.warnings);
  }

  return { violations, warnings };
}

/**
 * manifest topSections を検証する
 *
 * @param topSections manifest topSections
 * @param allowedLocales 製品同梱 locale 一覧
 */
export function lintThemeImportManifestTopSections(
  topSections: ThemeImportTopSections | undefined,
  allowedLocales: readonly string[],
): string[] {
  if (topSections?.html === undefined) {
    return [];
  }

  const violations: string[] = [];
  topSections.html.forEach((row, index) => {
    violations.push(
      ...validateThemeImportLocaleMap(
        row.bodyHtml,
        `topSections.html[${index}].bodyHtml`,
        allowedLocales,
      ),
    );
  });

  return violations;
}

/**
 * manifest の i18n フィールドを検証する
 *
 * @param manifest 取込 manifest
 */
export function lintThemeImportManifestI18n(
  manifest: ThemeImportManifest,
): ThemeImportManifestI18nLintResult {
  const allowedLocales = discoverThemeImportRequiredLocales();
  const stringsLint = lintThemeImportManifestStrings(
    manifest.strings,
    allowedLocales,
  );

  return {
    violations: [
      ...stringsLint.violations,
      ...lintThemeImportManifestTopSections(
        manifest.topSections,
        allowedLocales,
      ),
    ],
    warnings: stringsLint.warnings,
  };
}

/**
 * theme.i18n.json の JSON 文字列を生成する
 *
 * @param strings manifest strings
 */
export function buildThemeI18nJsonContent(strings: ThemeImportStrings): string {
  return `${JSON.stringify(strings, null, 2)}\n`;
}
