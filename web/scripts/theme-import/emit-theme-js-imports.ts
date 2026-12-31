/**
 * 変換 JSX が参照する実行時 import
 */

/**
 * formatPublishedDate を使う JSX なら import 行を返す
 *
 * @param jsx 変換済み JSX
 */
export function formatPublishedDateImportLine(jsx: string): string {
  if (!jsx.includes('formatPublishedDate(')) {
    return '';
  }

  if (jsx.includes('publishedDatePatternsWithDefaults(')) {
    return `import { formatPublishedDate, publishedDatePatternsWithDefaults } from '@/lib/formatPublishedDate';\n`;
  }

  return `import { formatPublishedDate } from '@/lib/formatPublishedDate';\n`;
}

/**
 * JSX が Link を使うなら import 行を返す
 *
 * @param jsx 変換済み JSX
 */
export function nextLinkImportLine(jsx: string): string {
  return /\bLink\b/.test(jsx) ? `import Link from 'next/link';\n` : '';
}

/**
 * JSX が publicHref を使うなら import 行を返す
 *
 * @param jsx 変換済み JSX
 */
export function publicHrefImportLine(jsx: string): string {
  return jsx.includes('publicHref(')
    ? `import { publicHref } from '@/lib/publicHref';\n`
    : '';
}

/**
 * 記事詳細 URL（from 付き）を使う JSX か
 *
 * @param jsx 変換済み JSX
 */
export function jsxUsesArticleDetailHref(jsx: string): boolean {
  return jsx.includes('articleDetailHref(');
}

/**
 * 一覧戻り href（listBackHref）を使う JSX か
 *
 * @param jsx 変換済み JSX
 */
export function jsxUsesListBackHref(jsx: string): boolean {
  return jsx.includes('listBackHref');
}

/**
 * 公開一覧 path（listPath）を使う JSX か
 *
 * @param jsx 変換済み JSX
 */
export function jsxUsesListPath(jsx: string): boolean {
  return (
    jsxUsesArticleDetailHref(jsx) ||
    jsxUsesListBackHref(jsx) ||
    jsx.includes('PublicPagination') ||
    jsx.includes('listPath={listPath}')
  );
}

/**
 * listBackNav ヘルパの import 行
 *
 * @param jsx 変換済み JSX
 * @param options homeTeaser 時は listHrefForBack 不要
 */
export function listBackNavImportLine(
  jsx: string,
  options?: { homeTeaser?: boolean },
): string {
  const names: string[] = [];
  if (jsxUsesListBackHref(jsx) && options?.homeTeaser !== true) {
    names.push('listHrefForBack');
  }
  if (jsx.includes('detailHrefWithListBack(')) {
    names.push('detailHrefWithListBack');
  }
  if (names.length === 0) {
    return '';
  }

  return `import { ${names.join(', ')} } from '@/lib/listBackNav';\n`;
}

/**
 * PublicPagination を使う JSX なら import 行を返す
 *
 * @param jsx 変換済み JSX
 */
export function publicPaginationImportLine(jsx: string): string {
  return jsx.includes('PublicPagination')
    ? `import { PublicPagination } from '@/themes/_shared/PublicPagination';\n`
    : '';
}

/**
 * 親一覧 path を listPath にするページ向け import
 *
 * @param jsx 変換済み JSX
 */
export function articleBackNavParentImportLine(jsx: string): string {
  if (!jsxUsesListPath(jsx)) {
    return '';
  }

  if (jsxUsesArticleDetailHref(jsx)) {
    return `import { articleDetailHref, ARTICLES_PARENT_PATH } from '@/lib/articleBackNav';\n`;
  }

  return `import { ARTICLES_PARENT_PATH } from '@/lib/articleBackNav';\n`;
}

/**
 * ハブ path を listPath にするページ向け import
 *
 * @param jsx 変換済み JSX
 */
export function articleBackNavHubImportLine(jsx: string): string {
  if (!jsxUsesListPath(jsx)) {
    return '';
  }

  if (jsxUsesArticleDetailHref(jsx)) {
    return `import { articleDetailHref, articleListPathFromSlug } from '@/lib/articleBackNav';\n`;
  }

  return `import { articleListPathFromSlug } from '@/lib/articleBackNav';\n`;
}

/**
 * 親一覧向け listPath／listBackHref 束縛
 *
 * @param jsx 変換済み JSX
 * @param options homeTeaser なら page 無し（TOP の記事枠）
 */
export function articleBackNavParentListPathBinding(
  jsx: string,
  options?: { homeTeaser?: boolean },
): string {
  if (!jsxUsesListPath(jsx)) {
    return '';
  }

  const usesBack = jsxUsesListBackHref(jsx);
  const usesPathIdent = /\blistPath\b/.test(jsx);
  const homeTeaser = options?.homeTeaser === true;

  if (homeTeaser) {
    if (usesBack && usesPathIdent) {
      return (
        `  const listPath = ARTICLES_PARENT_PATH;\n` +
        `  const listBackHref = ARTICLES_PARENT_PATH;\n`
      );
    }

    if (usesBack) {
      return `  const listBackHref = ARTICLES_PARENT_PATH;\n`;
    }

    if (usesPathIdent) {
      return `  const listPath = ARTICLES_PARENT_PATH;\n`;
    }

    return '';
  }

  let out = `  const listPath = ARTICLES_PARENT_PATH;\n`;
  if (usesBack) {
    out +=
      '  const listBackHref = listHrefForBack(listPath, articles.currentPage);\n';
  }

  return out;
}

/**
 * ハブ向け listPath／listBackHref 束縛
 *
 * @param jsx 変換済み JSX
 */
export function articleBackNavHubListPathBinding(jsx: string): string {
  if (!jsxUsesListPath(jsx)) {
    return '';
  }

  let out = `  const listPath = articleListPathFromSlug(slug);\n`;
  if (jsxUsesListBackHref(jsx)) {
    out +=
      '  const listBackHref = listHrefForBack(listPath, articles.currentPage);\n';
  }

  return out;
}
