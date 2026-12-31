/**
 * page.home から TOP セクション行を組み立てる（CLI 成功時）
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getThemePartById } from './catalog';
import { themeImportTopSectionsLine } from './cli-meta';
import { extractThemeTopSections } from './extract-theme-top-sections';
import {
  readThemeImportManifestFromDir,
  THEME_IMPORT_MANIFEST_FILE_NAME,
} from './manifest';
import { mergeThemeTopSectionsWithManifest } from './merge-theme-top-sections';

/**
 * 入力ディレクトリの page.home から SHOCOTTE_TOP_SECTIONS 行を作る
 *
 * ファイルが無ければ空配列。media の相対 src は Core が Media URL へ直す
 *
 * @param inputDir 部品 HTML ディレクトリ
 */
export function buildThemeImportTopSectionsLine(inputDir: string): string {
  const fileName = getThemePartById('page.home').inputFileName;
  const homePath = join(inputDir, fileName);
  const html = existsSync(homePath) ? readFileSync(homePath, 'utf8') : '';

  let manifestTopSections;
  const manifestPath = join(inputDir, THEME_IMPORT_MANIFEST_FILE_NAME);
  if (existsSync(manifestPath)) {
    const manifest = readThemeImportManifestFromDir(inputDir);
    manifestTopSections = manifest.topSections;
  }

  const extracted = extractThemeTopSections(html);
  const merged = mergeThemeTopSectionsWithManifest(
    extracted,
    manifestTopSections,
  );
  if (merged.violations.length > 0) {
    throw new Error(merged.violations.join('\n'));
  }

  return themeImportTopSectionsLine(merged.sections);
}
