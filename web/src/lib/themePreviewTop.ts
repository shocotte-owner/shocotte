/**
 * 管理テーマ選択用 TOP キャプチャ（テーマディレクトリ直下の固定ファイル名）
 *
 * 優先順: webp → png → jpg。CMS Media には載せない
 */
export const THEME_PREVIEW_TOP_CANDIDATE_FILE_NAMES = [
  'preview-top.webp',
  'preview-top.png',
  'preview-top.jpg',
] as const;

/**
 * 取込／フォルダ選択で受理する TOP キャプチャファイル名か
 *
 * @param fileName ベース名
 */
export function isThemePreviewTopFileName(fileName: string): boolean {
  return (THEME_PREVIEW_TOP_CANDIDATE_FILE_NAMES as readonly string[]).includes(
    fileName,
  );
}

/**
 * 入力ディレクトリに置かれたキャプチャの相対ファイル名を返す
 *
 * @param exists ファイル有無判定
 */
export function resolveThemePreviewTopFileName(
  exists: (fileName: string) => boolean,
): (typeof THEME_PREVIEW_TOP_CANDIDATE_FILE_NAMES)[number] | null {
  for (const fileName of THEME_PREVIEW_TOP_CANDIDATE_FILE_NAMES) {
    if (exists(fileName)) {
      return fileName;
    }
  }

  return null;
}
