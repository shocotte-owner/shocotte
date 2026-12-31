/**
 * page.top の data-shocotte-top-mode 検証
 */
import { parse } from 'parse5';
import { isKnownSlotForPart } from './catalog';
import {
  PAGE_TOP_ARTICLE_MODE_SLOTS,
  PAGE_TOP_PAGE_MODE_SLOTS,
} from './catalog-part-slots';
import {
  type LintHtmlElement,
  visitLintHtmlElements,
} from './lint-part-html-tree';
import { themeImportViolation } from './violation-codes';

const TOP_PAGE_MODE_SLOT_IDS = new Map<string, Set<string>>([
  ['page', new Set(PAGE_TOP_PAGE_MODE_SLOTS.map((slot) => slot.id))],
  ['article', new Set(PAGE_TOP_ARTICLE_MODE_SLOTS.map((slot) => slot.id))],
]);

/**
 * page.top のモード領域とスロット配置を検証する
 *
 * @param options HTML とファイル名
 */
export function lintTopPageModeRegions(options: {
  html: string;
  fileName: string;
}): string[] {
  const violations: string[] = [];
  const document = parse(options.html);
  const modeRoots = new Map<string, LintHtmlElement>();

  visitLintHtmlElements(document, (element) => {
    const modeAttr = element.attrs.find(
      (attr) => attr.name === 'data-shocotte-top-mode',
    );
    if (!modeAttr?.value) {
      return;
    }

    if (modeAttr.value !== 'page' && modeAttr.value !== 'article') {
      violations.push(
        themeImportViolation('top_mode.unknown', {
          fileName: options.fileName,
          mode: modeAttr.value,
        }),
      );
      return;
    }

    if (modeRoots.has(modeAttr.value)) {
      violations.push(
        themeImportViolation('top_mode.duplicate', {
          fileName: options.fileName,
          mode: modeAttr.value,
        }),
      );
      return;
    }

    modeRoots.set(modeAttr.value, element);
  });

  for (const mode of ['page', 'article'] as const) {
    if (!modeRoots.has(mode)) {
      violations.push(
        themeImportViolation('top_mode.missing', {
          fileName: options.fileName,
          mode,
        }),
      );
    }
  }

  visitLintHtmlElements(document, (element) => {
    const slotAttr = element.attrs.find(
      (attr) => attr.name === 'data-shocotte-slot',
    );
    if (!slotAttr?.value) {
      return;
    }

    if (!isKnownSlotForPart('page.top', slotAttr.value)) {
      return;
    }

    const mode = findAncestorTopMode(element, modeRoots);
    if (!mode) {
      violations.push(
        themeImportViolation('top_mode.slot_outside_region', {
          fileName: options.fileName,
          slotId: slotAttr.value,
        }),
      );
      return;
    }

    const allowedSlots = TOP_PAGE_MODE_SLOT_IDS.get(mode);
    if (!allowedSlots?.has(slotAttr.value)) {
      violations.push(
        themeImportViolation('top_mode.slot_not_allowed', {
          fileName: options.fileName,
          slotId: slotAttr.value,
          mode,
        }),
      );
    }
  });

  return violations;
}

/**
 * 要素の祖先から data-shocotte-top-mode 領域を特定する
 *
 * @param element スロット要素
 * @param modeRoots モード別ルート要素
 */
function findAncestorTopMode(
  element: LintHtmlElement,
  modeRoots: Map<string, LintHtmlElement>,
): string | undefined {
  for (const [mode, root] of modeRoots.entries()) {
    if (elementContains(root, element)) {
      return mode;
    }
  }

  return undefined;
}

/**
 * 祖先要素が子孫を含むか
 *
 * @param ancestor 祖先候補
 * @param descendant 子孫候補
 */
function elementContains(
  ancestor: LintHtmlElement,
  descendant: LintHtmlElement,
): boolean {
  if (ancestor === descendant) {
    return true;
  }

  for (const child of ancestor.childNodes) {
    if (child.nodeName === '#text' || child.nodeName === '#comment') {
      continue;
    }

    if (elementContains(child as LintHtmlElement, descendant)) {
      return true;
    }
  }

  return false;
}
