/**
 * 取込入力の TOP キャプチャをテーマ出力ディレクトリへコピーする
 */
import { resolveThemePreviewTopFileName } from '@/lib/themePreviewTop';
import { copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

/**
 * 入力に preview-top.* があれば出力テーマ直下へコピーする
 *
 * @param inputDir 取込入力ディレクトリ
 * @param themeDir 出力テーマディレクトリ
 * @return 書き込んだ絶対パス（無ければ null）
 */
export function copyThemePreviewTopIfPresent(
  inputDir: string,
  themeDir: string,
): string | null {
  const fileName = resolveThemePreviewTopFileName((name) =>
    existsSync(join(inputDir, name)),
  );
  if (fileName === null) {
    return null;
  }

  const dest = join(themeDir, fileName);
  copyFileSync(join(inputDir, fileName), dest);

  return dest;
}
