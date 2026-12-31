/**
 * page.home の top-section 枠（html / articles）変換
 */
import type { ThemePartId } from './catalog';
import {
  formatAttributeText,
  indentLines,
  type HtmlElement,
} from './convert-part-html-elements';

/**
 * html-body スロットを外枠 class 保持の dangerouslySetInnerHTML へ変換する
 *
 * @param element スロット要素
 * @param slug テーマ slug
 * @param slotId スロット ID
 * @param htmlVariable sanitizeHtml 済み HTML 変数名
 */
export function convertHtmlBodySlot(
  element: HtmlElement,
  slug: string,
  slotId: string,
  htmlVariable: string,
): string[] {
  const tag = element.tagName;
  const attrText = formatAttributeText(element, slug);

  if (slotId === 'top-html-body') {
    return [
      `{htmlBodies.map((item) =>
  item.bodyHtml ? (
    <${tag}${attrText} key={item.id} dangerouslySetInnerHTML={{ __html: item.bodyHtml }} />
  ) : null
)}`,
    ];
  }

  return [
    `{${htmlVariable} ? (
  <${tag}${attrText} dangerouslySetInnerHTML={{ __html: ${htmlVariable} }} />
) : null}`,
  ];
}

/**
 * articles 枠要素なら CMS に articles があるときだけ出す
 *
 * @param partId 部品 ID
 * @param element HTML 要素
 * @param lines 枠 JSX
 */
export function maybeWrapHomeArticlesTopSection(
  partId: ThemePartId,
  element: HtmlElement,
  lines: string[],
): string[] {
  if (partId === 'page.home' && readTopSectionType(element) === 'articles') {
    return wrapShowArticlesSection(lines);
  }

  return lines;
}

/**
 * data-shocotte-top-section 値を返す
 *
 * @param element HTML 要素
 */
function readTopSectionType(element: HtmlElement): string | undefined {
  return element.attrs.find((attr) => attr.name === 'data-shocotte-top-section')
    ?.value;
}

/**
 * articles 枠を CMS に articles があるときだけ出す
 *
 * @param lines 枠 JSX
 */
function wrapShowArticlesSection(lines: string[]): string[] {
  if (
    lines.length === 1 &&
    lines[0] !== undefined &&
    !lines[0].includes('\n')
  ) {
    return [`{showArticlesSection ? (`, `  ${lines[0]}`, `) : null}`];
  }

  return ['{showArticlesSection ? (', ...indentLines(lines, 2), ') : null}'];
}
