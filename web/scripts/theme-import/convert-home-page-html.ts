/**
 * page.home 部品 HTML をトップ JSX へ変換する
 */
import { type DefaultTreeAdapterTypes, parse } from 'parse5';
import { convertThemePartHtml } from './convert-part-html';
import { lintTopHomeSectionRegions } from './lint-part-html-top-section';

/** parse5 要素ノード */
type Element = DefaultTreeAdapterTypes.Element;
/** parse5 ツリーノード */
type Node = DefaultTreeAdapterTypes.Node;

/** セクション枠つき page.home の変換結果（HTML の木を保持） */
export type HomePageTreeConvertedJsx = {
  kind: 'tree';
  jsx: string;
};

/** page.home 変換結果（旧レイアウトは JSX 文字列） */
export type HomePageConvertedJsx = string | HomePageTreeConvertedJsx;

/**
 * セクション枠変換か
 */
export function isHomePageTreeConvertedJsx(
  value: HomePageConvertedJsx,
): value is HomePageTreeConvertedJsx {
  return typeof value === 'object' && value.kind === 'tree';
}

/**
 * page.home を変換する。セクション枠が無ければ従来の一枚 JSX
 *
 * @param options slug・HTML 本文
 */
export function convertHomePageHtml(options: {
  slug: string;
  html: string;
  skipLint?: boolean;
}): HomePageConvertedJsx {
  if (!options.skipLint) {
    const violations = lintTopHomeSectionRegions({
      html: options.html,
      fileName: 'page.home.html',
    });
    if (violations.length > 0) {
      throw new Error(violations.join('\n'));
    }
  }

  const jsx = convertThemePartHtml({
    slug: options.slug,
    partId: 'page.home',
    html: options.html,
    skipLint: true,
  });

  if (!htmlHasTopSection(options.html)) {
    return jsx;
  }

  return {
    kind: 'tree',
    jsx,
  };
}

/**
 * html / articles 枠の有無
 */
function htmlHasTopSection(html: string): boolean {
  return findTopSectionElement(html) !== undefined;
}

/**
 * data-shocotte-top-section が html または articles の要素を探す
 *
 * @param html page.home HTML
 */
function findTopSectionElement(html: string): Element | undefined {
  const document = parse(html);
  let found: Element | undefined;

  visitElements(document, (element) => {
    const attr = element.attrs.find(
      (item) => item.name === 'data-shocotte-top-section',
    );
    if (attr?.value === 'html' || attr?.value === 'articles') {
      found = element;
    }
  });

  return found;
}

/**
 * 要素ツリーを走査する
 *
 * @param node ノード
 * @param visit 訪問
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
