/**
 * テーマ取込 media（theme.import.meta.json の media）
 *
 * 部品の media/ は取込材料。公開 URL 化は Core の CMS Media 取込が担う
 * パス検証は @/lib/themeImportMediaPath
 */
import {
  isThemeImportMediaRelativePath,
  themeImportMediaExtension,
  themeImportSvgContainsScript,
} from '@/lib/themeImportMediaPath';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export {
  isThemeImportMediaRelativePath,
  normalizeThemeImportMediaList,
  themeImportSvgContainsScript,
} from '@/lib/themeImportMediaPath';

/**
 * 入力のテーマ media ファイルが安全か確認する
 *
 * @param sourcePath 実ファイルパス
 * @param relativePath parts 相対パス
 */
function assertThemeImportMediaFileSafe(
  sourcePath: string,
  relativePath: string,
): void {
  if (!isThemeImportMediaRelativePath(relativePath)) {
    throw new Error(
      `Invalid theme media path: ${relativePath} (media/file only; no media subfolders)`,
    );
  }

  if (themeImportMediaExtension(relativePath) !== 'svg') {
    return;
  }

  const content = readFileSync(sourcePath, 'utf8');
  if (themeImportSvgContainsScript(content)) {
    throw new Error(
      `Theme media file must not contain script: ${relativePath}`,
    );
  }
}

/**
 * 入力 dir に宣言どおりメディアがあるか調べる
 *
 * @param inputDir 部品ディレクトリ
 * @param mediaPaths 宣言済みパス
 */
export function assertThemeImportMediaFilesExist(
  inputDir: string,
  mediaPaths: readonly string[],
): void {
  for (const relativePath of mediaPaths) {
    const sourcePath = join(inputDir, relativePath);
    if (!existsSync(sourcePath)) {
      throw new Error(
        `Theme media file missing: ${relativePath} (listed in theme.import.meta.json)`,
      );
    }

    assertThemeImportMediaFileSafe(sourcePath, relativePath);
  }
}
