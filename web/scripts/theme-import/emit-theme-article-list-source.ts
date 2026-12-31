/**
 * ArticleListPage.tsx ソース生成
 */
import { articleListPageExportNameFromSlug } from './catalog';
import { buildThemePageI18nPreamble } from './emit-theme-i18n-preamble';
import {
  articleBackNavParentImportLine,
  articleBackNavParentListPathBinding,
  formatPublishedDateImportLine,
  listBackNavImportLine,
  nextLinkImportLine,
  publicHrefImportLine,
  publicPaginationImportLine,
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
 * ArticleListPage.tsx ソースを生成する
 *
 * @param slug テーマ slug
 * @param jsxBody 変換済み JSX
 */
export function buildArticleListPageSource(
  slug: string,
  jsxBody: string,
): string {
  const exportName = articleListPageExportNameFromSlug(slug);
  const i18n = buildThemePageI18nPreamble(jsxBody, slug);
  const usesEyebrow = jsxBody.includes('eyebrow');
  const props = usesEyebrow
    ? `{
  title,
  eyebrow,
  introHtml,
  articles,
}`
    : `{
  title,
  introHtml,
  articles,
}`;

  return `${formatPublishedDateImportLine(jsxBody)}${articleBackNavParentImportLine(jsxBody)}${listBackNavImportLine(jsxBody)}${publicHrefImportLine(jsxBody)}${publicPaginationImportLine(jsxBody)}${nextLinkImportLine(jsxBody)}${i18n.imports}import { sanitizeHtml } from '@/lib/html';
import type { ArticleListPageProps } from '@/themes/_shared/contracts';

/** ${slug} テーマの記事一覧ページ */
export async function ${exportName}(${props}: ArticleListPageProps) {
  const introBodyHtml = introHtml ? await sanitizeHtml(introHtml) : '';
${i18n.setup}${articleBackNavParentListPathBinding(jsxBody)}  return (
${indentJsxBody(jsxBody, 4)}
  );
}
`;
}
