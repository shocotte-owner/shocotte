/**
 * 部品 HTML → JSX 変換のフッターリンク列（二重 list-map）ヘルパ
 */
import type { ThemePartId } from './catalog';
import {
  formatAttributeText,
  indentLines,
  readSlotId,
  wrapElementWithChildren,
  type HtmlElement,
} from './convert-part-html-elements';
import {
  listDirectItemElements,
  wrapLinesInFooterLinkColumnsMap,
  wrapLinesInFooterLinksMap,
} from './convert-part-html-list-map';

/**
 * footer-link-columns 直下の列テンプレ要素を列挙する
 *
 * @param element 列コンテナ要素
 */
export function listFooterLinkColumnElements(
  element: HtmlElement,
): HtmlElement[] {
  const items: HtmlElement[] = [];

  for (const child of element.childNodes) {
    if (child.nodeName === '#text') {
      continue;
    }

    const childElement = child as HtmlElement;
    if (readSlotId(childElement) === 'footer-link-column') {
      items.push(childElement);
    }
  }

  return items;
}

/**
 * 列テンプレ内の ul をリンク map 化して JSX 行へ変換する
 *
 * @param element 列テンプレ要素
 * @param partId 部品 ID
 * @param slug テーマ slug
 * @param convertChild 子要素変換関数
 */
export function convertFooterLinkColumnTemplate(
  element: HtmlElement,
  partId: ThemePartId,
  slug: string,
  convertChild: (
    child: HtmlElement,
    partId: ThemePartId,
    slug: string,
  ) => string[],
): string[] {
  const tag = element.tagName;
  const attrText = formatAttributeText(element, slug);
  const childLines: string[] = [];

  for (const child of element.childNodes) {
    if (child.nodeName === '#text') {
      continue;
    }

    const childElement = child as HtmlElement;
    if (childElement.tagName === 'ul') {
      const itemElements = listDirectItemElements(childElement);
      if (itemElements.length === 0) {
        childLines.push(
          ...wrapElementWithChildren(
            'ul',
            formatAttributeText(childElement, slug),
            [],
          ),
        );
        continue;
      }

      const templateLines = convertChild(itemElements[0], partId, slug);
      const mapLines = wrapLinesInFooterLinksMap(templateLines);
      childLines.push(
        ...wrapElementWithChildren(
          'ul',
          formatAttributeText(childElement, slug),
          mapLines,
        ),
      );
      continue;
    }

    childLines.push(...convertChild(childElement, partId, slug));
  }

  return wrapElementWithChildren(tag, attrText, childLines);
}

/**
 * footer-link-columns スロットを二重 map へ変換する
 *
 * @param element 列コンテナ要素
 * @param slug テーマ slug
 * @param partId 部品 ID
 * @param convertChild 子要素変換関数
 */
export function convertFooterLinkColumnsSlot(
  element: HtmlElement,
  slug: string,
  partId: ThemePartId,
  convertChild: (
    child: HtmlElement,
    partId: ThemePartId,
    slug: string,
  ) => string[],
): string[] {
  const tag = element.tagName;
  const attrText = formatAttributeText(element, slug);
  const columnElements = listFooterLinkColumnElements(element);

  if (columnElements.length === 0) {
    const childLines = element.childNodes.flatMap((child) => {
      if (child.nodeName === '#text') {
        return [];
      }

      return convertChild(child as HtmlElement, partId, slug);
    });

    return wrapElementWithChildren(tag, attrText, childLines);
  }

  const columnTemplate = columnElements[0];
  if (columnTemplate === undefined) {
    return wrapElementWithChildren(tag, attrText, []);
  }

  const columnLines = convertFooterLinkColumnTemplate(
    columnTemplate,
    partId,
    slug,
    convertChild,
  );
  const mapLines = wrapLinesInFooterLinkColumnsMap(columnLines);

  return wrapElementWithChildren(tag, attrText, mapLines);
}

/**
 * フッター列 map のインデント付き行を組み立てる（テスト用エクスポート）
 *
 * @param columnLines 列テンプレ JSX 行
 */
export function buildFooterLinkColumnsMapLines(
  columnLines: string[],
): string[] {
  return wrapLinesInFooterLinkColumnsMap(columnLines);
}

/**
 * フッターリンク map のインデント付き行を組み立てる（テスト用エクスポート）
 *
 * @param itemLines リンク 1 件 JSX 行
 */
export function buildFooterLinksMapLines(itemLines: string[]): string[] {
  return wrapLinesInFooterLinksMap(itemLines);
}

/**
 * 複数行 JSX のインデント（テスト用）
 *
 * @param lines JSX 行
 * @param spaces スペース数
 */
export function indentFooterMapLines(
  lines: string[],
  spaces: number,
): string[] {
  return indentLines(lines, spaces);
}
