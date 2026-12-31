/**
 * 会員部品 HTML の form-view 周りの <form> ラッパーを <div> に正規化する
 */
import { parseFragment, serializeOuter } from 'parse5';
import {
  visitLintHtmlElements,
  type LintHtmlElement,
} from './lint-part-html-tree';

/**
 * 要素配下に form-view スロットがあるか
 *
 * @param element 走査ルート
 */
function elementContainsFormViewSlot(element: LintHtmlElement): boolean {
  let found = false;

  visitLintHtmlElements(element, (el) => {
    const slotAttr = el.attrs.find(
      (attr) => attr.name === 'data-shocotte-slot',
    );
    if (slotAttr?.value === 'form-view') {
      found = true;
    }
  });

  return found;
}

/**
 * form-view を包む <form> があるか（会員部品 lint 用）
 *
 * @param html 部品 HTML
 */
export function memberPartHasFormViewFormWrapper(html: string): boolean {
  const fragment = parseFragment(html);
  let found = false;

  for (const child of fragment.childNodes) {
    visitLintHtmlElements(child, (element) => {
      if (element.tagName === 'form' && elementContainsFormViewSlot(element)) {
        found = true;
      }
    });
  }

  return found;
}

/**
 * form-view を包む <form> を class 保持の <div> に置き換える
 *
 * @param html 部品 HTML
 */
export function normalizeMemberPartFormViewWrappers(html: string): string {
  const fragment = parseFragment(html);

  for (const child of fragment.childNodes) {
    visitLintHtmlElements(child, (element) => {
      if (element.tagName === 'form' && elementContainsFormViewSlot(element)) {
        element.tagName = 'div';
      }
    });
  }

  return fragment.childNodes.map((node) => serializeOuter(node)).join('\n');
}
