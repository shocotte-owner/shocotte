/**
 * StaticPage.tsx ソース生成（chrome 任意パーツ）
 */
import { staticPageExportNameFromSlug } from './catalog';
import { buildThemePageI18nPreamble } from './emit-theme-i18n-preamble';
import { publicHrefImportLine } from './emit-theme-js-imports';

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
 * StaticPage.tsx ソースを生成する
 *
 * @param slug テーマ slug
 * @param jsxBody 変換済み JSX
 */
export function buildStaticPageSource(slug: string, jsxBody: string): string {
  const exportName = staticPageExportNameFromSlug(slug);
  const i18n = buildThemePageI18nPreamble(jsxBody, slug);
  const usesChrome = jsxBody.includes('chrome.');
  const chromeImport = usesChrome
    ? `import { staticPageChromeFromPublicPage } from '@/themes/_shared/pages/staticPageChrome';\n`
    : '';
  const chromeLine = usesChrome
    ? '  const chrome = staticPageChromeFromPublicPage(page);\n'
    : '';

  return `${chromeImport}${publicHrefImportLine(jsxBody)}${i18n.imports}import { sanitizeHtml } from '@/lib/html';
import type { StaticPageProps } from '@/themes/_shared/contracts';

/** ${slug} テーマの固定ページ */
export async function ${exportName}({ page }: StaticPageProps) {
${i18n.setup}${chromeLine}  const bodyHtml = page.body ? await sanitizeHtml(page.body) : '';

  return (
${indentJsxBody(jsxBody, 4)}
  );
}
`;
}
