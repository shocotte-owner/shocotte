/**
 * 変換済み JSX からテーマページ / layout ソースを生成する。
 */
import {
  articleDetailPageExportNameFromSlug,
  articleListPageExportNameFromSlug,
  articlesHubPageExportNameFromSlug,
  formPageExportNameFromSlug,
  homePageExportNameFromSlug,
  layoutExportNameFromSlug,
  staticPageExportNameFromSlug,
  topPageExportNameFromSlug,
  type ThemePartId,
} from './catalog';
import type { FormPageConvertedJsx } from './convert-form-page-html';
import type { HomePageConvertedJsx } from './convert-home-page-html';
import type { TopPageConvertedJsx } from './convert-top-page-html';
import { buildEcPagesIndexFragments } from './emit-theme-ec-page-sources';
import { buildMemberPagesIndexFragments } from './emit-theme-member-page-sources';

export { indentJsxBody } from './emit-theme-indent';

export { buildStaticPageSource } from './emit-theme-static-page-source';

export { buildHomePageSource } from './emit-theme-home-page-source';

export { buildArticleListPageSource } from './emit-theme-article-list-source';

export { buildArticleDetailPageSource } from './emit-theme-article-detail-source';

export { buildArticlesHubPageSource } from './emit-theme-articles-hub-source';

export { buildFormPageSource } from './emit-theme-form-page-source';

export { buildTopPageSource } from './emit-theme-top-page-source';

export { buildLayoutSource } from './emit-theme-layout-source';

/** 部品 ID ごとの変換結果 */
export type ConvertedThemePartJsx<T extends ThemePartId = ThemePartId> =
  T extends 'page.top'
    ? TopPageConvertedJsx
    : T extends 'page.form'
      ? string | FormPageConvertedJsx
      : T extends 'page.home'
        ? HomePageConvertedJsx
        : string;

/** 部品ごとの変換済み JSX 本文 */
export type ConvertedThemeParts = {
  [K in ThemePartId]?: ConvertedThemePartJsx<K>;
};

/**
 * slug から theme.meta export 名を導出する
 *
 * @param slug テーマ slug
 */
export function metaExportNameFromSlug(slug: string): string {
  const segments = slug.split(/[-_]+/).filter(Boolean);
  const camel = segments
    .map((segment, index) => {
      const lower = segment.toLowerCase();
      if (index === 0) {
        return lower;
      }

      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join('');

  return `${camel || 'theme'}Meta`;
}

/**
 * pages エントリと対応 import を組み立てる
 *
 * @param slug テーマ slug
 * @param convertedParts 提供された部品
 */
function buildThemePagesIndexFragments(
  slug: string,
  convertedParts: ConvertedThemeParts,
): { imports: string[]; pageEntries: string[] } {
  const imports: string[] = [];
  const pageEntries: string[] = [];
  const pageSpecs = [
    {
      part: 'page.home' as const,
      exportName: homePageExportNameFromSlug(slug),
      path: './pages/HomePage',
      key: 'home',
    },
    {
      part: 'page.article-list' as const,
      exportName: articleListPageExportNameFromSlug(slug),
      path: './pages/ArticleListPage',
      key: 'articleList',
    },
    {
      part: 'page.article-detail' as const,
      exportName: articleDetailPageExportNameFromSlug(slug),
      path: './pages/ArticleDetailPage',
      key: 'articleDetail',
    },
    {
      part: 'page.static' as const,
      exportName: staticPageExportNameFromSlug(slug),
      path: './pages/StaticPage',
      key: 'staticPage',
    },
    {
      part: 'page.articles-hub' as const,
      exportName: articlesHubPageExportNameFromSlug(slug),
      path: './pages/ArticlesHubPage',
      key: 'articlesHub',
    },
    {
      part: 'page.form' as const,
      exportName: formPageExportNameFromSlug(slug),
      path: './pages/FormPage',
      key: 'formPage',
    },
    {
      part: 'page.top' as const,
      exportName: topPageExportNameFromSlug(slug),
      path: './pages/TopPage',
      key: 'topPage',
    },
  ];

  for (const spec of pageSpecs) {
    if (convertedParts[spec.part] === undefined) {
      continue;
    }

    imports.push(`import { ${spec.exportName} } from '${spec.path}';`);
    pageEntries.push(`${spec.key}: ${spec.exportName}`);
  }

  return { imports, pageEntries };
}

/**
 * index.ts ソースを生成する
 *
 * @param slug テーマ slug
 * @param convertedParts 提供された部品
 */
export function buildIndexSource(
  slug: string,
  convertedParts: ConvertedThemeParts,
): string {
  const metaExport = metaExportNameFromSlug(slug);
  const imports: string[] = [
    "import './tokens.css';",
    '',
    "import type { ThemePackage } from '@/themes/_shared/contracts';",
    `import { ${metaExport} } from './theme.meta';`,
  ];
  const themeEntries: string[] = [
    `slug: ${JSON.stringify(slug)}`,
    `meta: ${metaExport}`,
  ];

  const layoutJsx = convertedParts['layout.shell'];
  if (layoutJsx !== undefined) {
    const layoutExport = layoutExportNameFromSlug(slug);
    imports.push(`import { ${layoutExport} } from './layout';`);
    themeEntries.push(`Layout: ${layoutExport}`);
    if (layoutJsx.includes('breadcrumbItems')) {
      themeEntries.push('breadcrumbInLayout: true');
    }
  }

  const pages = buildThemePagesIndexFragments(slug, convertedParts);
  imports.push(...pages.imports);
  themeEntries.push(`pages: {\n    ${pages.pageEntries.join(',\n    ')}\n  }`);

  const memberFragments = buildMemberPagesIndexFragments(slug, convertedParts);
  imports.push(...memberFragments.imports);
  if (memberFragments.themeEntry !== null) {
    themeEntries.push(memberFragments.themeEntry);
  }

  const ecFragments = buildEcPagesIndexFragments(slug, convertedParts);
  imports.push(...ecFragments.imports);
  if (ecFragments.themeEntry !== null) {
    themeEntries.push(ecFragments.themeEntry);
  }

  return `${imports.join('\n')}

/** ${slug} テーマパッケージ */
export const theme: ThemePackage = {
  ${themeEntries.join(',\n  ')},
};
`;
}
