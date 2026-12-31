/**
 * HomePage.tsx ソース生成（旧一枚 JSX / セクション枠の木）
 */
import { homePageExportNameFromSlug } from './catalog';
import {
  isHomePageTreeConvertedJsx,
  type HomePageConvertedJsx,
  type HomePageTreeConvertedJsx,
} from './convert-home-page-html';
import { buildThemePageI18nPreamble } from './emit-theme-i18n-preamble';
import {
  articleBackNavParentImportLine,
  articleBackNavParentListPathBinding,
  formatPublishedDateImportLine,
  listBackNavImportLine,
  nextLinkImportLine,
  publicHrefImportLine,
} from './emit-theme-js-imports';

/**
 * JSX 本文をインデントする
 *
 * @param body JSX 本文
 * @param spaces 先頭スペース数
 */
function indentJsxBody(body: string, spaces: number): string {
  const prefix = ' '.repeat(spaces);
  return body
    .split('\n')
    .map((line) => (line.length > 0 ? `${prefix}${line}` : line))
    .join('\n');
}

/**
 * HomePage.tsx ソースを生成する
 *
 * @param slug テーマ slug
 * @param converted 変換済み JSX
 */
export function buildHomePageSource(
  slug: string,
  converted: HomePageConvertedJsx,
): string {
  if (isHomePageTreeConvertedJsx(converted)) {
    return buildHomePageTreeSource(slug, converted);
  }

  return buildHomePageLegacySource(slug, converted);
}

/**
 * 旧レイアウト（一枚 JSX）の HomePage
 */
function buildHomePageLegacySource(slug: string, jsxBody: string): string {
  const exportName = homePageExportNameFromSlug(slug);
  const i18n = buildThemePageI18nPreamble(jsxBody, slug);
  const asyncKeyword = i18n.async ? 'async ' : '';

  return `${formatPublishedDateImportLine(jsxBody)}${articleBackNavParentImportLine(jsxBody)}${listBackNavImportLine(jsxBody, { homeTeaser: true })}${publicHrefImportLine(jsxBody)}${nextLinkImportLine(jsxBody)}${i18n.imports}import type { HomePageProps } from '@/themes/_shared/contracts';
import Link from 'next/link';

/** ${slug} テーマのトップページ */
export ${asyncKeyword}function ${exportName}({ settings, articles }: HomePageProps) {
${i18n.setup}${articleBackNavParentListPathBinding(jsxBody, { homeTeaser: true })}  return (
${indentJsxBody(jsxBody, 4)}
  );
}
`;
}

/**
 * セクション枠つき HomePage（テーマ HTML の兄弟順を保つ）
 */
function buildHomePageTreeSource(
  slug: string,
  converted: HomePageTreeConvertedJsx,
): string {
  const exportName = homePageExportNameFromSlug(slug);
  const jsx = converted.jsx;
  const htmlBodiesDecl = jsx.includes('htmlBodies')
    ? `  const htmlBodies = await Promise.all(
    sections
      .filter(
        (section): section is Extract<TopPublicSection, { type: 'html' }> =>
          section.type === 'html',
      )
      .map(async (section) => ({
        id: section.id,
        bodyHtml: await sanitizeHtml(section.bodyHtml),
      })),
  );
`
    : '';
  const showArticlesDecl = jsx.includes('showArticlesSection')
    ? `  const showArticlesSection = sections.some(
    (section) => section.type === 'articles',
  );
`
    : '';
  const typeImport = jsx.includes('htmlBodies')
    ? `import type { TopPublicSection } from '@/lib/types';
`
    : '';
  const i18n = buildThemePageI18nPreamble(jsx, slug);

  return `${formatPublishedDateImportLine(jsx)}${articleBackNavParentImportLine(jsx)}${listBackNavImportLine(jsx, { homeTeaser: true })}${publicHrefImportLine(jsx)}${nextLinkImportLine(jsx)}${i18n.imports}import { sanitizeHtml } from '@/lib/html';
${typeImport}import type { HomePageProps } from '@/themes/_shared/contracts';
import { HomePage as SharedHomePage } from '@/themes/_shared/pages/HomePage';

/** ${slug} テーマのトップページ（セクション枠） */
export async function ${exportName}({
  settings,
  articles,
  sections,
}: HomePageProps) {
  if (sections === undefined) {
    return <SharedHomePage settings={settings} articles={articles} />;
  }

${i18n.setup}${htmlBodiesDecl}${showArticlesDecl}${articleBackNavParentListPathBinding(jsx, { homeTeaser: true })}  return (
${indentJsxBody(jsx, 4)}
  );
}
`;
}
