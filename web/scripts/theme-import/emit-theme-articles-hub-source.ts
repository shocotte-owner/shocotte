/**
 * ArticlesHubPage.tsx ソース生成
 */
import { articlesHubPageExportNameFromSlug } from './catalog';
import { buildThemePageI18nPreamble } from './emit-theme-i18n-preamble';
import {
  articleBackNavHubImportLine,
  articleBackNavHubListPathBinding,
  formatPublishedDateImportLine,
  jsxUsesListPath,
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
 * ArticlesHubPage.tsx ソースを生成する
 *
 * @param slug テーマ slug
 * @param jsxBody 変換済み JSX
 */
export function buildArticlesHubPageSource(
  slug: string,
  jsxBody: string,
): string {
  const exportName = articlesHubPageExportNameFromSlug(slug);
  const i18n = buildThemePageI18nPreamble(jsxBody, slug);
  const usesEyebrow = jsxBody.includes('eyebrow');
  const usesListPath = jsxUsesListPath(jsxBody);
  const propParts = ['title'];
  if (usesListPath) {
    propParts.push('slug');
  }
  if (usesEyebrow) {
    propParts.push('eyebrow');
  }
  propParts.push('introHtml', 'articles');
  const props = `{ ${propParts.join(', ')} }`;

  return `${formatPublishedDateImportLine(jsxBody)}${articleBackNavHubImportLine(jsxBody)}${listBackNavImportLine(jsxBody)}${publicHrefImportLine(jsxBody)}${publicPaginationImportLine(jsxBody)}${nextLinkImportLine(jsxBody)}${i18n.imports}import { sanitizeHtml } from '@/lib/html';
import type { ArticlesHubProps } from '@/themes/_shared/contracts';

/** ${slug} テーマの記事一覧ハブページ */
export async function ${exportName}(${props}: ArticlesHubProps) {
${i18n.setup}  const introBodyHtml = introHtml ? await sanitizeHtml(introHtml) : '';
${articleBackNavHubListPathBinding(jsxBody)}
  return (
${indentJsxBody(jsxBody, 4)}
  );
}
`;
}
