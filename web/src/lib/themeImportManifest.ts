/**
 * テーマ取り込み用メタファイル（管理 UI・CLI 共通のパース）
 */
import {
  isValidThemeImportLocaleTag,
  isValidThemeImportStringKey,
} from '@/lib/themeImportLocales';
import { normalizeThemeImportMediaList } from '@/lib/themeImportMediaPath';
import { assertValidThemeImportSlug } from '@/lib/themeImportSlug';

/** 取り込みパッケージに必須のメタファイル名 */
export const THEME_IMPORT_MANIFEST_FILE_NAME = 'theme.import.meta.json';

/** locale コード → 文言 */
export type ThemeImportLocaleMap = Record<string, string>;

/** manifest strings: テーマ内キー → locale マップ */
export type ThemeImportStrings = Record<string, ThemeImportLocaleMap>;

/** topSections の html 行（CMS top_sections の bodyHtml と同型の translatable） */
export type ThemeImportTopHtmlSection = {
  bodyHtml: ThemeImportLocaleMap;
};

/** manifest topSections（html 行の locale マップ。articles は部品 HTML から抽出） */
export type ThemeImportTopSections = {
  html?: ThemeImportTopHtmlSection[];
};

/** メタファイル JSON の形状 */
export interface ThemeImportManifest {
  slug: string;
  name: string;
  description?: string;
  /** テーマ独自の会員ページ部品を含むか */
  coversMember?: boolean;
  /** テーマ独自の EC ページ部品を含むか */
  coversEc?: boolean;
  /** 取込材料のメディア（parts 相対。例: media/hero.png）。公開は CMS Media */
  media?: string[];
  /** 短いテーマ固有文言（3b）。キーは data-shocotte-i18n-key と一致 */
  strings?: ThemeImportStrings;
  /** TOP html 塊の locale マップ（3a）。CMS top_sections の html 行と 1:1 */
  topSections?: ThemeImportTopSections;
}

/**
 * JSON 文字列をオブジェクトとしてパースする
 *
 * @param raw JSON 文字列
 */
function parseManifestJsonObject(raw: string): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    throw new Error(`${THEME_IMPORT_MANIFEST_FILE_NAME} is not valid JSON`);
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`${THEME_IMPORT_MANIFEST_FILE_NAME} must be a JSON object`);
  }

  return parsed as Record<string, unknown>;
}

/**
 * 必須文字列フィールドを読み取る
 *
 * @param record JSON オブジェクト
 * @param key フィールド名
 * @param label エラーメッセージ用ラベル
 */
function readRequiredManifestString(
  record: Record<string, unknown>,
  key: string,
  label: string,
): string {
  const value = record[key];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(
      `${THEME_IMPORT_MANIFEST_FILE_NAME}: "${key}" (${label}) is required`,
    );
  }

  return value.trim();
}

/**
 * 任意の boolean フィールドを読み取る（省略時は false）
 *
 * @param record JSON オブジェクト
 * @param key フィールド名
 */
function readOptionalManifestBoolean(
  record: Record<string, unknown>,
  key: string,
): boolean {
  const value = record[key];
  if (value === undefined) {
    return false;
  }

  if (typeof value !== 'boolean') {
    throw new Error(
      `${THEME_IMPORT_MANIFEST_FILE_NAME}: "${key}" must be a boolean`,
    );
  }

  return value;
}

/**
 * 任意の説明文フィールドを読み取る
 *
 * @param record JSON オブジェクト
 */
function readOptionalManifestDescription(
  record: Record<string, unknown>,
): string | undefined {
  const description = record.description;
  if (description === undefined) {
    return undefined;
  }

  if (typeof description !== 'string') {
    throw new Error(
      `${THEME_IMPORT_MANIFEST_FILE_NAME}: "description" must be a string`,
    );
  }

  return description.trim() !== '' ? description.trim() : undefined;
}

/**
 * translatable 値（単言語 string または locale マップ）を読む
 *
 * @param wire JSON 値
 * @param fieldLabel エラー用フィールド名
 */
function readThemeImportLocaleMapWire(
  wire: unknown,
  fieldLabel: string,
): ThemeImportLocaleMap {
  if (typeof wire === 'string') {
    return { ja: wire };
  }

  if (wire === null || typeof wire !== 'object' || Array.isArray(wire)) {
    throw new Error(
      `${THEME_IMPORT_MANIFEST_FILE_NAME}: "${fieldLabel}" must be a string or locale map object`,
    );
  }

  const map: ThemeImportLocaleMap = {};
  for (const [locale, text] of Object.entries(wire)) {
    if (!isValidThemeImportLocaleTag(locale)) {
      throw new Error(
        `${THEME_IMPORT_MANIFEST_FILE_NAME}: "${fieldLabel}.${locale}" is not a valid locale code`,
      );
    }

    if (typeof text !== 'string') {
      throw new Error(
        `${THEME_IMPORT_MANIFEST_FILE_NAME}: "${fieldLabel}.${locale}" must be a string`,
      );
    }

    map[locale] = text;
  }

  return map;
}

/**
 * manifest strings を読む
 *
 * @param wire JSON 値
 */
function readOptionalThemeImportStrings(
  wire: unknown,
): ThemeImportStrings | undefined {
  if (wire === undefined) {
    return undefined;
  }

  if (wire === null || typeof wire !== 'object' || Array.isArray(wire)) {
    throw new Error(
      `${THEME_IMPORT_MANIFEST_FILE_NAME}: "strings" must be an object`,
    );
  }

  const strings: ThemeImportStrings = {};
  for (const [key, value] of Object.entries(wire)) {
    if (!isValidThemeImportStringKey(key)) {
      throw new Error(
        `${THEME_IMPORT_MANIFEST_FILE_NAME}: "strings.${key}" is not a valid string key`,
      );
    }

    strings[key] = readThemeImportLocaleMapWire(value, `strings.${key}`);
  }

  return strings;
}

/**
 * manifest topSections.html の 1 行を読む
 *
 * @param entry JSON 値
 * @param index 配列インデックス
 */
function readThemeImportTopHtmlSectionWire(
  entry: unknown,
  index: number,
): ThemeImportTopHtmlSection {
  if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
    throw new Error(
      `${THEME_IMPORT_MANIFEST_FILE_NAME}: "topSections.html[${index}]" must be an object`,
    );
  }

  const bodyHtmlWire = (entry as Record<string, unknown>).bodyHtml;
  if (bodyHtmlWire === undefined) {
    throw new Error(
      `${THEME_IMPORT_MANIFEST_FILE_NAME}: "topSections.html[${index}].bodyHtml" is required`,
    );
  }

  return {
    bodyHtml: readThemeImportLocaleMapWire(
      bodyHtmlWire,
      `topSections.html[${index}].bodyHtml`,
    ),
  };
}

/**
 * manifest topSections を読む
 *
 * @param wire JSON 値
 */
function readOptionalThemeImportTopSections(
  wire: unknown,
): ThemeImportTopSections | undefined {
  if (wire === undefined) {
    return undefined;
  }

  if (wire === null || typeof wire !== 'object' || Array.isArray(wire)) {
    throw new Error(
      `${THEME_IMPORT_MANIFEST_FILE_NAME}: "topSections" must be an object`,
    );
  }

  const record = wire as Record<string, unknown>;
  const htmlWire = record.html;
  if (htmlWire === undefined) {
    return {};
  }

  if (!Array.isArray(htmlWire)) {
    throw new Error(
      `${THEME_IMPORT_MANIFEST_FILE_NAME}: "topSections.html" must be an array`,
    );
  }

  return {
    html: htmlWire.map((entry, index) =>
      readThemeImportTopHtmlSectionWire(entry, index),
    ),
  };
}

/**
 * メタファイル JSON をパースして検証する
 *
 * @param raw JSON 文字列
 */
export function parseThemeImportManifestJson(raw: string): ThemeImportManifest {
  const record = parseManifestJsonObject(raw);
  const slug = readRequiredManifestString(record, 'slug', 'テーマ識別子');
  const name = readRequiredManifestString(record, 'name', '表示名');

  assertValidThemeImportSlug(slug);

  const media = normalizeThemeImportMediaList(record.media);
  const strings = readOptionalThemeImportStrings(record.strings);
  const topSections = readOptionalThemeImportTopSections(record.topSections);

  return {
    slug,
    name,
    description: readOptionalManifestDescription(record),
    coversMember: readOptionalManifestBoolean(record, 'coversMember'),
    coversEc: readOptionalManifestBoolean(record, 'coversEc'),
    ...(media.length > 0 ? { media } : {}),
    ...(strings !== undefined ? { strings } : {}),
    ...(topSections !== undefined ? { topSections } : {}),
  };
}

/**
 * ファイル一覧からメタファイルを探してパースする
 *
 * @param files 選択されたファイル
 */
export async function readThemeImportManifestFromFiles(
  files: File[],
): Promise<ThemeImportManifest | null> {
  const manifestFile = files.find(
    (file) => file.name === THEME_IMPORT_MANIFEST_FILE_NAME,
  );
  if (!manifestFile) {
    return null;
  }

  const raw = await manifestFile.text();
  return parseThemeImportManifestJson(raw);
}

/**
 * multipart に載せる部品ファイル名（テーマメディアは media/ 付き）
 *
 * フォルダ選択時は `{テーマ}/ファイル` または `{テーマ}/media/ファイル` のみ解釈する
 *
 * @param file 選択ファイル
 * @param mediaPaths manifest.media
 */
export function themeImportPartUploadFileName(
  file: File,
  mediaPaths: readonly string[] = [],
): string {
  const relative = file.webkitRelativePath?.replaceAll('\\', '/') ?? '';
  if (relative === '') {
    return themeImportPartUploadNameWithoutRelative(file.name, mediaPaths);
  }

  return themeImportPartUploadNameFromRelative(relative, file.name, mediaPaths);
}

/**
 * webkitRelativePath 無しのときのアップロード名
 *
 * @param fileName ファイル名
 * @param mediaPaths manifest.media
 */
function themeImportPartUploadNameWithoutRelative(
  fileName: string,
  mediaPaths: readonly string[],
): string {
  const asMedia = `media/${fileName}`;
  if (mediaPaths.includes(asMedia)) {
    return asMedia;
  }

  return fileName;
}

/**
 * フォルダ相対パスからアップロード名を決める
 *
 * @param relative webkitRelativePath
 * @param fileName ファイル名
 * @param mediaPaths manifest.media
 */
function themeImportPartUploadNameFromRelative(
  relative: string,
  fileName: string,
  mediaPaths: readonly string[],
): string {
  const segments = relative.split('/').filter((segment) => segment !== '');

  if (segments.length === 3 && segments[1] === 'media') {
    const candidate = `media/${segments[2] ?? ''}`;
    if (mediaPaths.includes(candidate) || mediaPaths.length === 0) {
      return candidate;
    }
  }

  if (segments.length === 2) {
    return segments[1] ?? fileName;
  }

  return relative;
}

/**
 * 選択ファイルに足りない manifest.media パスを返す
 *
 * @param files 選択ファイル
 * @param mediaPaths manifest.media
 */
export function listMissingThemeImportMediaPaths(
  files: readonly File[],
  mediaPaths: readonly string[],
): string[] {
  if (mediaPaths.length === 0) {
    return [];
  }

  const selected = new Set(
    files.map((file) => themeImportPartUploadFileName(file, mediaPaths)),
  );

  return mediaPaths.filter((path) => !selected.has(path));
}
