import {
  listMissingThemeImportMediaPaths,
  readThemeImportManifestFromFiles,
  THEME_IMPORT_MANIFEST_FILE_NAME,
  themeImportPartUploadFileName,
} from '@/lib/themeImportManifest';
import {
  isThemeImportMediaRelativePath,
  themeImportMediaExtension,
  themeImportSvgContainsScript,
} from '@/lib/themeImportMediaPath';
import { isThemePreviewTopFileName } from '@/lib/themePreviewTop';
import { isThemeTokensAppendFileName } from '@/lib/themeTokensAppend';

const LAYOUT_SHELL_FILE = 'layout.shell.html';

/**
 * フォルダ選択で受理する生ファイル数の上限（巨大ツリー誤選択防止）
 */
export const THEME_IMPORT_MAX_FOLDER_FILES = 200;

/** 取り込みフォームのファイル選択結果 */
export interface ThemeImportFileSelection {
  selectedFiles: File[];
  /** 選択した生ファイル数 */
  rawCount: number;
  /** 取り込み対象外として除外した件数 */
  excludedCount: number;
  /** 上限超過で全体を拒否したか */
  overLimit: boolean;
  hasManifest: boolean;
  hasLayoutShell: boolean;
}

/**
 * フォルダ選択の相対パスが取込対象か
 *
 * 受理: `{テーマ}/meta|html|preview-top.*` または `{テーマ}/media/ファイル`
 *
 * @param relativePath webkitRelativePath
 */
export function isThemeImportFolderRelativePath(relativePath: string): boolean {
  const segments = relativePath
    .replaceAll('\\', '/')
    .split('/')
    .filter((segment) => segment !== '');

  if (segments.length === 2) {
    const fileName = segments[1] ?? '';
    if (fileName === THEME_IMPORT_MANIFEST_FILE_NAME) {
      return true;
    }

    if (isThemePreviewTopFileName(fileName)) {
      return true;
    }

    if (isThemeTokensAppendFileName(fileName)) {
      return true;
    }

    return fileName.endsWith('.html') && !fileName.includes('/');
  }

  if (segments.length === 3 && segments[1] === 'media') {
    return isThemeImportMediaRelativePath(`media/${segments[2] ?? ''}`);
  }

  return false;
}

/**
 * フォルダ選択に混ざる不要ファイルを除く
 *
 * @param files 選択ファイル
 */
export function filterThemeImportPartFiles(files: readonly File[]): File[] {
  return files.filter((file) => {
    const relative = file.webkitRelativePath?.replaceAll('\\', '/') ?? '';
    if (relative !== '' && !isThemeImportFolderRelativePath(relative)) {
      return false;
    }

    const uploadName = themeImportPartUploadFileName(file, []);
    if (uploadName === THEME_IMPORT_MANIFEST_FILE_NAME) {
      return true;
    }

    if (isThemePreviewTopFileName(uploadName)) {
      return true;
    }

    if (isThemeTokensAppendFileName(uploadName)) {
      return true;
    }

    if (!uploadName.includes('/') && uploadName.endsWith('.html')) {
      return true;
    }

    return isThemeImportMediaRelativePath(uploadName);
  });
}

/**
 * script 入り SVG を選択から除く
 *
 * @param files フィルタ後のファイル
 */
export async function removeUnsafeThemeImportSvgFiles(
  files: readonly File[],
): Promise<{ files: File[]; removedCount: number }> {
  const kept: File[] = [];
  let removedCount = 0;

  for (const file of files) {
    const uploadName = themeImportPartUploadFileName(file, []);
    if (themeImportMediaExtension(uploadName) !== 'svg') {
      kept.push(file);
      continue;
    }

    const content = await file.text();
    if (themeImportSvgContainsScript(content)) {
      removedCount += 1;
      continue;
    }

    kept.push(file);
  }

  return { files: kept, removedCount };
}

/**
 * 選択ファイルから取り込みフォーム状態を導出する
 *
 * @param files 選択されたファイル
 */
export function deriveThemeImportFileSelection(
  files: File[],
): ThemeImportFileSelection {
  const rawCount = files.length;
  if (rawCount > THEME_IMPORT_MAX_FOLDER_FILES) {
    return {
      selectedFiles: [],
      rawCount,
      excludedCount: rawCount,
      overLimit: true,
      hasManifest: false,
      hasLayoutShell: false,
    };
  }

  const selectedFiles = filterThemeImportPartFiles(files);

  return {
    selectedFiles,
    rawCount,
    excludedCount: rawCount - selectedFiles.length,
    overLimit: false,
    hasManifest: selectedFiles.some(
      (file) => file.name === THEME_IMPORT_MANIFEST_FILE_NAME,
    ),
    hasLayoutShell: selectedFiles.some(
      (file) => file.name === LAYOUT_SHELL_FILE,
    ),
  };
}

/**
 * ファイル選択から取り込みフォーム状態を導出する
 *
 * @param files ブラウザの FileList
 */
export function deriveThemeImportFileSelectionFromInput(
  files: FileList | null,
): ThemeImportFileSelection {
  if (!files) {
    return deriveThemeImportFileSelection([]);
  }

  return deriveThemeImportFileSelection(Array.from(files));
}

/**
 * 選択ファイルからメタファイルを読み込む
 *
 * @param files 選択されたファイル
 */
export async function loadThemeImportManifestFromSelection(
  files: File[],
): Promise<{
  slug: string;
  name: string;
  media: string[];
} | null> {
  const manifest = await readThemeImportManifestFromFiles(files);
  if (!manifest) {
    return null;
  }

  return {
    slug: manifest.slug,
    name: manifest.name,
    media: manifest.media ?? [],
  };
}

/**
 * 選択に足りない media を検出する（フォーム用）
 *
 * @param files 選択ファイル
 * @param mediaPaths manifest.media
 */
export function missingThemeImportMediaFromSelection(
  files: readonly File[],
  mediaPaths: readonly string[],
): string[] {
  return listMissingThemeImportMediaPaths(files, mediaPaths);
}
