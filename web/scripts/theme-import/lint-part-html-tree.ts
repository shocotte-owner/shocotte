/**
 * 部品 HTML リンター向け parse5 ツリー走査
 */
import { type DefaultTreeAdapterTypes, parse } from 'parse5';

/** parse5 要素ノード */
export type LintHtmlElement = DefaultTreeAdapterTypes.Element;
/** parse5 ツリーノード */
export type LintHtmlNode = DefaultTreeAdapterTypes.Node;

/**
 * 要素ツリーを走査する
 *
 * @param node 現在ノード
 * @param visit 要素訪問コールバック
 */
export function visitLintHtmlElements(
  node: LintHtmlNode,
  visit: (element: LintHtmlElement) => void,
): void {
  if (node.nodeName === '#text' || node.nodeName === '#comment') {
    return;
  }

  const element = node as LintHtmlElement;
  if (element.tagName) {
    visit(element);
  }

  for (const child of element.childNodes) {
    visitLintHtmlElements(child, visit);
  }
}

/**
 * HTML から data-shocotte-slot 属性値を列挙する
 *
 * @param html 部品 HTML
 */
export function listShocotteSlotIdsFromHtml(html: string): string[] {
  const document = parse(html);
  const slotIds: string[] = [];

  visitLintHtmlElements(document, (element) => {
    const slotAttr = element.attrs.find(
      (attr) => attr.name === 'data-shocotte-slot',
    );
    if (slotAttr?.value) {
      slotIds.push(slotAttr.value);
    }
  });

  return slotIds;
}

/**
 * HTML 内の data-shocotte-slot 要素を列挙する
 *
 * @param html 部品 HTML
 * @param slotId スロット ID
 */
export function findShocotteSlotElementsInHtml(
  html: string,
  slotId: string,
): LintHtmlElement[] {
  const document = parse(html);
  const matches: LintHtmlElement[] = [];

  visitLintHtmlElements(document, (element) => {
    const slotAttr = element.attrs.find(
      (attr) => attr.name === 'data-shocotte-slot',
    );
    if (slotAttr?.value === slotId) {
      matches.push(element);
    }
  });

  return matches;
}
