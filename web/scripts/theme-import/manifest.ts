/**
 * テーマ取り込み用メタファイル（CLI・MCP。パースは @/lib を使う）
 */
import {
  type ThemeImportLocaleMap,
  type ThemeImportManifest,
  type ThemeImportStrings,
  type ThemeImportTopSections,
  parseThemeImportManifestJson,
  THEME_IMPORT_MANIFEST_FILE_NAME,
} from '@/lib/themeImportManifest';
import { assertValidThemeImportSlug } from '@/lib/themeImportSlug';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { THEME_DESCRIPTION_PLACEHOLDER } from './brief-theme-description';

export { parseThemeImportManifestJson, THEME_IMPORT_MANIFEST_FILE_NAME };
export type {
  ThemeImportLocaleMap,
  ThemeImportManifest,
  ThemeImportStrings,
  ThemeImportTopSections,
};

/**
 * サンプル用 locale マップ（渡した locale のみ載せる）
 *
 * @param perLocale locale ごとの文言
 */
function buildThemeImportLocalePlaceholderMap(
  perLocale: Record<string, string>,
): ThemeImportLocaleMap {
  const map: ThemeImportLocaleMap = {};

  for (const [locale, text] of Object.entries(perLocale)) {
    map[locale] = text;
  }

  if (Object.keys(map).length === 0) {
    throw new Error('Theme import manifest sample locale map is empty');
  }

  return map;
}

/**
 * メタファイル JSON 文字列を生成する
 *
 * @param manifest メタ内容
 */
export function buildThemeImportManifestJson(
  manifest: ThemeImportManifest,
): string {
  const payload: ThemeImportManifest = {
    slug: manifest.slug,
    name: manifest.name,
    coversMember: manifest.coversMember === true,
    coversEc: manifest.coversEc === true,
  };
  if (manifest.description !== undefined && manifest.description !== '') {
    payload.description = manifest.description;
  }
  if (manifest.media !== undefined && manifest.media.length > 0) {
    payload.media = manifest.media;
  }
  if (manifest.strings !== undefined) {
    payload.strings = manifest.strings;
  }
  if (manifest.topSections !== undefined) {
    payload.topSections = manifest.topSections;
  }

  return `${JSON.stringify(payload, null, 2)}\n`;
}

/**
 * ブリーフ用のメタファイルサンプルを返す
 *
 * @param slug テーマ識別子
 * @param name 表示名
 */
export function buildThemeImportManifestSample(
  slug: string,
  name: string,
): ThemeImportManifest {
  assertValidThemeImportSlug(slug);

  const strings: ThemeImportStrings = {
    'articleList.badge': buildThemeImportLocalePlaceholderMap({
      ja: 'News',
      en: 'News',
    }),
    'memberLogin.badge': buildThemeImportLocalePlaceholderMap({
      ja: 'Member',
      en: 'Member',
    }),
    'memberLogin.lead': buildThemeImportLocalePlaceholderMap({
      ja: '文庫とマイページへ続きます。',
      en: 'Continue to the library and your account.',
    }),
  };

  const topSections: ThemeImportTopSections = {
    html: [
      {
        bodyHtml: buildThemeImportLocalePlaceholderMap({
          ja: '<section class="hero">…</section>',
          en: '<section class="hero">…</section>',
        }),
      },
    ],
  };

  return {
    slug,
    name,
    description: THEME_DESCRIPTION_PLACEHOLDER,
    coversMember: false,
    coversEc: false,
    media: ['media/hero.png'],
    strings,
    topSections,
  };
}

/**
 * 入力ディレクトリからメタファイルを読み込む
 *
 * @param inputDir 部品 HTML ディレクトリ
 */
export function readThemeImportManifestFromDir(
  inputDir: string,
): ThemeImportManifest {
  const path = join(inputDir, THEME_IMPORT_MANIFEST_FILE_NAME);
  const raw = readFileSync(path, 'utf8');

  return parseThemeImportManifestJson(raw);
}
