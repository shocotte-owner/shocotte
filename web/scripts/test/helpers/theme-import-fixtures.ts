import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  parseThemeImportManifestJson,
  type ThemeImportStrings,
} from '@/lib/themeImportManifest';
import { getThemePartById } from '../../theme-import/catalog';
import { EC_THEME_PART_IDS } from '../../theme-import/catalog-ec-parts';
import { MEMBER_THEME_PART_IDS } from '../../theme-import/catalog-member-parts';
import { convertFormPageHtml } from '../../theme-import/convert-form-page-html';
import { convertHomePageHtml } from '../../theme-import/convert-home-page-html';
import { convertThemePartHtml } from '../../theme-import/convert-part-html';
import { convertTopPageHtml } from '../../theme-import/convert-top-page-html';
import type { ConvertedThemeParts } from '../../theme-import/emit-theme-page-sources';
import { testFixturesDir } from './paths';

const FIXTURES_ROOT = testFixturesDir('theme-import');

/**
 * テーマ import フィクスチャ HTML を読む
 *
 * @param packageDir fixtures 直下のディレクトリ名（例: valid, corp）
 * @param fileName 部品 HTML ファイル名
 */
export function readThemeImportFixture(
  packageDir: string,
  fileName: string,
): string {
  return readFileSync(join(FIXTURES_ROOT, packageDir, fileName), 'utf8');
}

/**
 * theme-import フィクスチャを相対パスで読む（例: valid/layout.shell.html）
 *
 * @param relativePath fixtures/theme-import 直下の相対パス
 */
export function readThemeImportFixturePath(relativePath: string): string {
  return readFileSync(join(FIXTURES_ROOT, relativePath), 'utf8');
}

/**
 * フィクスチャディレクトリの絶対パスを返す
 *
 * @param packageDir fixtures 直下のディレクトリ名
 */
export function themeImportFixtureDir(packageDir: string): string {
  return join(FIXTURES_ROOT, packageDir);
}

/**
 * フィクスチャ manifest の strings を読む（無ければ undefined）
 *
 * @param packageDir fixtures 直下のディレクトリ名
 */
function readFixtureManifestStrings(
  packageDir: string,
): ThemeImportStrings | undefined {
  const manifestPath = join(
    FIXTURES_ROOT,
    packageDir,
    'theme.import.meta.json',
  );
  if (!existsSync(manifestPath)) {
    return undefined;
  }

  return parseThemeImportManifestJson(readFileSync(manifestPath, 'utf8'))
    .strings;
}

/**
 * フィクスチャ一式から変換済み部品を組み立てる
 *
 * @param slug テーマ slug
 * @param packageDir fixtures 直下のディレクトリ名
 * @param options skipHomeLint はテスト corp の枠外マークアップを変換器だけ見るとき
 */
export function buildConvertedPartsFromFixtureDir(
  slug: string,
  packageDir: string,
  options?: { skipHomeLint?: boolean },
): ConvertedThemeParts {
  const manifestStrings = readFixtureManifestStrings(packageDir);
  const convertedParts: ConvertedThemeParts = {
    'layout.shell': convertThemePartHtml({
      slug,
      partId: 'layout.shell',
      html: readThemeImportFixture(packageDir, 'layout.shell.html'),
      manifestStrings,
    }),
    'page.home': convertHomePageHtml({
      slug,
      html: readThemeImportFixture(packageDir, 'page.home.html'),
      skipLint: options?.skipHomeLint === true,
    }),
    'page.article-list': convertThemePartHtml({
      slug,
      partId: 'page.article-list',
      html: readThemeImportFixture(packageDir, 'page.article-list.html'),
      manifestStrings,
    }),
    'page.article-detail': convertThemePartHtml({
      slug,
      partId: 'page.article-detail',
      html: readThemeImportFixture(packageDir, 'page.article-detail.html'),
      manifestStrings,
    }),
    'page.static': convertThemePartHtml({
      slug,
      partId: 'page.static',
      html: readThemeImportFixture(packageDir, 'page.static.html'),
      manifestStrings,
    }),
    'page.articles-hub': convertThemePartHtml({
      slug,
      partId: 'page.articles-hub',
      html: readThemeImportFixture(packageDir, 'page.articles-hub.html'),
      manifestStrings,
    }),
    'page.form': convertFormPageHtml({
      slug,
      html: readThemeImportFixture(packageDir, 'page.form.html'),
    }),
    'page.top': convertTopPageHtml({
      slug,
      html: readThemeImportFixture(packageDir, 'page.top.html'),
    }),
  };

  for (const partId of MEMBER_THEME_PART_IDS) {
    const fileName = getThemePartById(partId).inputFileName;
    const filePath = join(FIXTURES_ROOT, packageDir, fileName);
    if (!existsSync(filePath)) {
      continue;
    }

    convertedParts[partId] = convertThemePartHtml({
      slug,
      partId,
      html: readFileSync(filePath, 'utf8'),
      manifestStrings,
    });
  }

  for (const partId of EC_THEME_PART_IDS) {
    const fileName = getThemePartById(partId).inputFileName;
    const filePath = join(FIXTURES_ROOT, packageDir, fileName);
    if (!existsSync(filePath)) {
      continue;
    }

    convertedParts[partId] = convertThemePartHtml({
      slug,
      partId,
      html: readFileSync(filePath, 'utf8'),
      manifestStrings,
    });
  }

  return convertedParts;
}
