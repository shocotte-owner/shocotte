/**
 * EC ページ部品の view スロット ラッパー検証
 */
import { parseFragment } from 'parse5';
import { EC_VIEW_SLOT_IDS, isEcViewThemePartId } from './catalog-ec-parts';
import {
  visitLintHtmlElements,
  type LintHtmlElement,
} from './lint-part-html-tree';
import { themeImportViolation } from './violation-codes';

/**
 * 要素配下に EC view スロットがあるか
 *
 * @param element 走査ルート
 */
function elementContainsEcViewSlot(element: LintHtmlElement): boolean {
  let found = false;

  visitLintHtmlElements(element, (el) => {
    const slotAttr = el.attrs.find(
      (attr) => attr.name === 'data-shocotte-slot',
    );
    if (
      slotAttr !== undefined &&
      (EC_VIEW_SLOT_IDS as readonly string[]).includes(slotAttr.value)
    ) {
      found = true;
    }
  });

  return found;
}

/**
 * EC view スロットを包む <form> があるか
 *
 * @param html 部品 HTML
 */
export function ecPartHasViewFormWrapper(html: string): boolean {
  const fragment = parseFragment(html);
  let found = false;

  for (const child of fragment.childNodes) {
    visitLintHtmlElements(child, (element) => {
      if (element.tagName === 'form' && elementContainsEcViewSlot(element)) {
        found = true;
      }
    });
  }

  return found;
}

/**
 * EC view 部品で view スロットを <form> で包むことを拒否する
 *
 * @param options 部品 ID・HTML・ファイル名
 */
export function lintEcPartViewFormWrapperViolations(options: {
  partId: string;
  html: string;
  fileName: string;
}): string[] {
  if (!isEcViewThemePartId(options.partId)) {
    return [];
  }

  if (!ecPartHasViewFormWrapper(options.html)) {
    return [];
  }

  return [
    themeImportViolation('ec.view_form_wrapper', {
      fileName: options.fileName,
      partId: options.partId,
    }),
  ];
}
