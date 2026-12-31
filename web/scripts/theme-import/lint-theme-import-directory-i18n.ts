/**
 * 部品ディレクトリ lint の manifest i18n 検証
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  readThemeImportManifestFromDir,
  THEME_IMPORT_MANIFEST_FILE_NAME,
  type ThemeImportStrings,
} from './manifest';
import {
  lintThemeImportManifestI18n,
  type ThemeImportManifestI18nLintResult,
} from './theme-import-manifest-i18n';

/** ディレクトリ manifest i18n lint 結果 */
export type ThemeImportDirectoryManifestLint =
  ThemeImportManifestI18nLintResult & {
    manifestStrings?: ThemeImportStrings;
  };

/**
 * 入力ディレクトリの manifest i18n を検証する
 *
 * @param inputDir 部品 HTML ディレクトリ
 */
export function lintThemeImportDirectoryManifestI18n(
  inputDir: string,
): ThemeImportDirectoryManifestLint {
  const manifestPath = join(inputDir, THEME_IMPORT_MANIFEST_FILE_NAME);
  if (!existsSync(manifestPath)) {
    return { violations: [], warnings: [] };
  }

  const manifest = readThemeImportManifestFromDir(inputDir);
  const i18nLint = lintThemeImportManifestI18n(manifest);

  return {
    manifestStrings: manifest.strings,
    violations: i18nLint.violations,
    warnings: i18nLint.warnings,
  };
}
