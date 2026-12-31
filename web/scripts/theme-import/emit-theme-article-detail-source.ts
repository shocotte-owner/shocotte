/**
 * ArticleDetailPage.tsx ソース生成
 */
import { articleDetailPageExportNameFromSlug } from './catalog';
import { buildThemePageI18nPreamble } from './emit-theme-i18n-preamble';
import {
  formatPublishedDateImportLine,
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
 * ArticleDetailPage.tsx ソースを生成する
 *
 * @param slug テーマ slug
 * @param jsxBody 変換済み JSX
 */
export function buildArticleDetailPageSource(
  slug: string,
  jsxBody: string,
): string {
  const exportName = articleDetailPageExportNameFromSlug(slug);
  const i18n = buildThemePageI18nPreamble(jsxBody, slug);
  const usesBack =
    jsxBody.includes('backHref') || jsxBody.includes('backLabel');
  const props = usesBack ? '{ article, backHref, backLabel }' : '{ article }';

  return `${formatPublishedDateImportLine(jsxBody)}${publicHrefImportLine(jsxBody)}${nextLinkImportLine(jsxBody)}${i18n.imports}import { sanitizeHtml } from '@/lib/html';
import type { ArticleDetailPageProps } from '@/themes/_shared/contracts';

/** ${slug} テーマの記事詳細ページ */
export async function ${exportName}(${props}: ArticleDetailPageProps) {
${i18n.setup}  const bodyHtml = article.body ? await sanitizeHtml(article.body) : '';

  return (
${indentJsxBody(jsxBody, 4)}
  );
}
`;
}
