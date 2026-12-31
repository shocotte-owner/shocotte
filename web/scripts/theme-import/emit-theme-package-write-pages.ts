/**
 * 変換済みページ部品をテーマディレクトリへ書き込む。
 */
import { join } from 'node:path';
import { getThemePartById } from './catalog';
import { EC_THEME_PART_IDS } from './catalog-ec-parts';
import { MEMBER_THEME_PART_IDS } from './catalog-member-parts';
import { isFormPageConvertedJsx } from './convert-form-page-html';
import { buildEcPageSource } from './emit-theme-ec-page-sources';
import { buildFormViewSource } from './emit-theme-form-view-source';
import { buildMemberPageSource } from './emit-theme-member-page-sources';
import {
  buildArticleDetailPageSource,
  buildArticleListPageSource,
  buildArticlesHubPageSource,
  buildFormPageSource,
  buildHomePageSource,
  buildStaticPageSource,
  buildTopPageSource,
  type ConvertedThemeParts,
} from './emit-theme-page-sources';

/**
 * 変換済みページ部品を書き込む
 *
 * @param options slug・テーマディレクトリ・変換済み部品
 */
export function writeConvertedPageParts(options: {
  slug: string;
  themeDir: string;
  convertedParts: ConvertedThemeParts;
  writeThemeFile: (filePath: string, content: string) => void;
}): string[] {
  const written: string[] = [];
  const { slug, themeDir, convertedParts, writeThemeFile } = options;

  if (convertedParts['page.home']) {
    const homePath = join(themeDir, 'pages/HomePage.tsx');
    writeThemeFile(
      homePath,
      buildHomePageSource(slug, convertedParts['page.home']),
    );
    written.push(homePath);
  }

  if (convertedParts['page.article-list']) {
    const articleListPath = join(themeDir, 'pages/ArticleListPage.tsx');
    writeThemeFile(
      articleListPath,
      buildArticleListPageSource(slug, convertedParts['page.article-list']),
    );
    written.push(articleListPath);
  }

  if (convertedParts['page.article-detail']) {
    const articleDetailPath = join(themeDir, 'pages/ArticleDetailPage.tsx');
    writeThemeFile(
      articleDetailPath,
      buildArticleDetailPageSource(slug, convertedParts['page.article-detail']),
    );
    written.push(articleDetailPath);
  }

  if (convertedParts['page.static']) {
    const staticPath = join(themeDir, 'pages/StaticPage.tsx');
    writeThemeFile(
      staticPath,
      buildStaticPageSource(slug, convertedParts['page.static']),
    );
    written.push(staticPath);
  }

  if (convertedParts['page.articles-hub']) {
    const articlesHubPath = join(themeDir, 'pages/ArticlesHubPage.tsx');
    writeThemeFile(
      articlesHubPath,
      buildArticlesHubPageSource(slug, convertedParts['page.articles-hub']),
    );
    written.push(articlesHubPath);
  }

  if (convertedParts['page.form']) {
    const formConverted = convertedParts['page.form'];
    if (
      isFormPageConvertedJsx(formConverted) &&
      formConverted.formViewJsx !== null
    ) {
      const formViewPath = join(themeDir, 'pages/FormView.tsx');
      writeThemeFile(
        formViewPath,
        buildFormViewSource(slug, formConverted.formViewJsx),
      );
      written.push(formViewPath);
    }

    const formPath = join(themeDir, 'pages/FormPage.tsx');
    writeThemeFile(formPath, buildFormPageSource(slug, formConverted));
    written.push(formPath);
  }

  if (convertedParts['page.top']) {
    const topPath = join(themeDir, 'pages/TopPage.tsx');
    writeThemeFile(
      topPath,
      buildTopPageSource(slug, Boolean(convertedParts['page.home'])),
    );
    written.push(topPath);
  }

  written.push(...writeConvertedMemberPageParts(options));
  written.push(...writeConvertedEcPageParts(options));

  return written;
}

/**
 * 変換済み会員ページ部品を書き込む
 *
 * @param options slug・テーマディレクトリ・変換済み部品
 */
function writeConvertedMemberPageParts(options: {
  slug: string;
  themeDir: string;
  convertedParts: ConvertedThemeParts;
  writeThemeFile: (filePath: string, content: string) => void;
}): string[] {
  const written: string[] = [];
  const { slug, themeDir, convertedParts, writeThemeFile } = options;

  for (const partId of MEMBER_THEME_PART_IDS) {
    const jsx = convertedParts[partId];
    if (typeof jsx !== 'string') {
      continue;
    }

    const outputPath = getThemePartById(partId).outputPath;
    const memberPath = join(themeDir, outputPath);
    writeThemeFile(memberPath, buildMemberPageSource(slug, partId, jsx));
    written.push(memberPath);
  }

  return written;
}

/**
 * 変換済み EC ページ部品を書き込む
 *
 * @param options slug・テーマディレクトリ・変換済み部品
 */
function writeConvertedEcPageParts(options: {
  slug: string;
  themeDir: string;
  convertedParts: ConvertedThemeParts;
  writeThemeFile: (filePath: string, content: string) => void;
}): string[] {
  const written: string[] = [];
  const { slug, themeDir, convertedParts, writeThemeFile } = options;

  for (const partId of EC_THEME_PART_IDS) {
    const jsx = convertedParts[partId];
    if (typeof jsx !== 'string') {
      continue;
    }

    const outputPath = getThemePartById(partId).outputPath;
    const ecPath = join(themeDir, outputPath);
    writeThemeFile(ecPath, buildEcPageSource(slug, partId, jsx));
    written.push(ecPath);
  }

  return written;
}
