/**
 * テーマ取込専用メディアのパス検証（管理 UI・CLI 共通）
 *
 * 部品の media/ は取込材料。公開は CMS Media（/storage/...）。parts 相対は media/file.ext（media 直下のみ）
 */

/** パス本体（拡張子を含む media/ 相対。サブフォルダ不可） */
const THEME_IMPORT_MEDIA_BASENAME_PATTERN = /^media\/[A-Za-z0-9._-]+$/;

/**
 * テーマ media で許可する拡張子（小文字）
 *
 * PHP `App\Support\ThemeImportMediaPath` と同じ一覧に保つ
 */
export const THEME_IMPORT_MEDIA_EXTENSIONS = [
  'png',
  'jpg',
  'jpeg',
  'webp',
  'gif',
  'svg',
  'ico',
  'woff',
  'woff2',
  'ttf',
  'otf',
] as const;

/**
 * メディア相対パスの拡張子（小文字）。不正なら null
 *
 * @param path 候補
 */
export function themeImportMediaExtension(path: string): string | null {
  const normalized = path.trim().replaceAll('\\', '/');
  const slash = normalized.lastIndexOf('/');
  const base = slash >= 0 ? normalized.slice(slash + 1) : normalized;
  const dot = base.lastIndexOf('.');
  if (dot <= 0 || dot === base.length - 1) {
    return null;
  }

  return base.slice(dot + 1).toLowerCase();
}

/**
 * 許可拡張子か
 *
 * @param extension 小文字拡張子
 */
export function isThemeImportMediaExtension(extension: string): boolean {
  return (THEME_IMPORT_MEDIA_EXTENSIONS as readonly string[]).includes(
    extension.toLowerCase(),
  );
}

/**
 * メディア相対パスとして合法か（media/file.ext のみ。media/○○/ は不可）
 *
 * @param path 候補
 */
export function isThemeImportMediaRelativePath(path: string): boolean {
  const normalized = path.trim().replaceAll('\\', '/');
  if (!THEME_IMPORT_MEDIA_BASENAME_PATTERN.test(normalized)) {
    return false;
  }

  const extension = themeImportMediaExtension(normalized);
  if (extension === null) {
    return false;
  }

  return isThemeImportMediaExtension(extension);
}

/**
 * SVG 本文に script / javascript: URI / インラインイベントがあるか
 *
 * @param content SVG 文字列
 */
export function themeImportSvgContainsScript(content: string): boolean {
  if (/<script[\s>]/i.test(content)) {
    return true;
  }

  if (/\bjavascript\s*:/i.test(content)) {
    return true;
  }

  return /\son[a-z]+\s*=/i.test(content);
}

/**
 * manifest.media 配列を検証して正規化する
 *
 * @param value JSON の media
 */
export function normalizeThemeImportMediaList(value: unknown): string[] {
  if (value === undefined) {
    return [];
  }

  if (!Array.isArray(value)) {
    throw new Error(
      'theme.import.meta.json: "media" must be an array of strings',
    );
  }

  const normalized: string[] = [];
  const seen = new Set<string>();

  for (const entry of value) {
    if (typeof entry !== 'string' || entry.trim() === '') {
      throw new Error(
        'theme.import.meta.json: "media" entries must be non-empty strings',
      );
    }

    const path = entry.trim().replaceAll('\\', '/');
    if (!isThemeImportMediaRelativePath(path)) {
      throw new Error(
        `theme.import.meta.json: invalid media path "${entry}" (use media/file-name with an allowed image or font extension; no media subfolders)`,
      );
    }

    if (seen.has(path)) {
      throw new Error(`theme.import.meta.json: duplicate media path "${path}"`);
    }

    seen.add(path);
    normalized.push(path);
  }

  return normalized;
}
