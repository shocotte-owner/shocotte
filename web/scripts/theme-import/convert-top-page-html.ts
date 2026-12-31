/**
 * page.top 部品 HTML をモード別 JSX へ変換する。
 */
import { type DefaultTreeAdapterTypes, parse, serializeOuter } from 'parse5';
import { convertThemePartHtml } from './convert-part-html';
import { lintTopPageModeRegions } from './lint-part-html';

/** parse5 要素ノード */
type Element = DefaultTreeAdapterTypes.Element;
/** parse5 ツリーノード */
type Node = DefaultTreeAdapterTypes.Node;

/** page.top 変換結果 */
export interface TopPageConvertedJsx {
  pageModeJsx: string;
  articleModeJsx: string;
}

/** TOP ページモード */
export type TopPageMode = 'page' | 'article';

/**
 * page.top 部品 HTML をモード別 JSX へ変換する
 *
 * @param options slug・HTML 本文
 */
export function convertTopPageHtml(options: {
  slug: string;
  html: string;
  skipLint?: boolean;
}): TopPageConvertedJsx {
  if (!options.skipLint) {
    const violations = lintTopPageModeRegions({
      html: options.html,
      fileName: 'page.top.html',
    });
    if (violations.length > 0) {
      throw new Error(violations.join('\n'));
    }
  }

  const pageModeHtml = serializeTopModeSection(options.html, 'page');
  const articleModeHtml = serializeTopModeSection(options.html, 'article');

  return {
    pageModeJsx: convertThemePartHtml({
      slug: options.slug,
      partId: 'page.top',
      html: pageModeHtml,
      skipLint: true,
    }),
    articleModeJsx: convertThemePartHtml({
      slug: options.slug,
      partId: 'page.top',
      html: articleModeHtml,
      skipLint: true,
    }),
  };
}

/**
 * data-shocotte-top-mode 要素を HTML 文字列へ直列化する
 *
 * @param html 部品 HTML 全文
 * @param mode TOP モード
 */
function serializeTopModeSection(html: string, mode: TopPageMode): string {
  const element = findTopModeElement(html, mode);
  if (!element) {
    throw new Error(
      `page.top is missing data-shocotte-top-mode="${mode}" section`,
    );
  }

  return serializeOuter(element);
}

/**
 * data-shocotte-top-mode を持つ要素を検索する
 *
 * @param html 部品 HTML
 * @param mode TOP モード
 */
function findTopModeElement(
  html: string,
  mode: TopPageMode,
): Element | undefined {
  const document = parse(html);
  let found: Element | undefined;

  visitElements(document, (element) => {
    const modeAttr = element.attrs.find(
      (attr) => attr.name === 'data-shocotte-top-mode',
    );
    if (modeAttr?.value === mode) {
      found = element;
    }
  });

  return found;
}

/**
 * 要素ツリーを走査する
 *
 * @param node 現在ノード
 * @param visit 要素訪問コールバック
 */
function visitElements(node: Node, visit: (element: Element) => void): void {
  if (node.nodeName === '#text' || node.nodeName === '#comment') {
    return;
  }

  const element = node as Element;
  if (element.tagName) {
    visit(element);
  }

  for (const child of element.childNodes) {
    visitElements(child, visit);
  }
}
