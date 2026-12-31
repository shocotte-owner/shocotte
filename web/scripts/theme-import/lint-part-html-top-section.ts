/**
 * page.home の data-shocotte-top-section 検証
 */
import { type DefaultTreeAdapterTypes, parse } from 'parse5';
import {
  type LintHtmlElement,
  visitLintHtmlElements,
} from './lint-part-html-tree';
import { themeImportViolation } from './violation-codes';

/** parse5 文書 */
type LintHtmlDocument = DefaultTreeAdapterTypes.Document;

const TOP_SECTION_TYPES = ['html', 'articles'] as const;

/** TOP セクション種別 */
type TopSectionType = (typeof TOP_SECTION_TYPES)[number];

/**
 * 種別文字列か
 */
function isTopSectionType(value: string): value is TopSectionType {
  return TOP_SECTION_TYPES.some((type) => type === value);
}

/**
 * page.home のセクション枠を検証する（無いときは旧レイアウトとして合法）
 *
 * @param options HTML とファイル名
 */
export function lintTopHomeSectionRegions(options: {
  html: string;
  fileName: string;
}): string[] {
  const violations: string[] = [];
  const document = parse(options.html);
  const roots = new Map<string, LintHtmlElement>();

  visitLintHtmlElements(document, (element) => {
    const attr = element.attrs.find(
      (item) => item.name === 'data-shocotte-top-section',
    );
    if (!attr?.value) {
      return;
    }

    if (!isTopSectionType(attr.value)) {
      violations.push(
        themeImportViolation('top_section.unknown', {
          fileName: options.fileName,
          mode: attr.value,
        }),
      );
      return;
    }

    if (roots.has(attr.value)) {
      violations.push(
        themeImportViolation('top_section.duplicate', {
          fileName: options.fileName,
          mode: attr.value,
        }),
      );
      return;
    }

    roots.set(attr.value, element);
  });

  if (roots.size === 0) {
    return violations;
  }

  for (const type of TOP_SECTION_TYPES) {
    if (!roots.has(type)) {
      violations.push(
        themeImportViolation('top_section.missing', {
          fileName: options.fileName,
          mode: type,
        }),
      );
    }
  }

  const htmlRoot = roots.get('html');
  if (htmlRoot && !regionHasSlot(htmlRoot, 'top-html-body')) {
    violations.push(
      themeImportViolation('top_section.slot_missing', {
        fileName: options.fileName,
        mode: 'html',
        slotId: 'top-html-body',
      }),
    );
  }

  const articlesRoot = roots.get('articles');
  if (articlesRoot && !regionHasSlot(articlesRoot, 'articles')) {
    violations.push(
      themeImportViolation('top_section.slot_missing', {
        fileName: options.fileName,
        mode: 'articles',
        slotId: 'articles',
      }),
    );
  }

  const frames = [...roots.values()];
  if (frames.length > 0 && htmlHasOutsideTopSectionMarkup(document, frames)) {
    violations.push(
      themeImportViolation('top_section.outside_markup', {
        fileName: options.fileName,
      }),
    );
  }

  return violations;
}

/**
 * 文書ラッパーか
 */
function isDocumentWrapper(element: LintHtmlElement): boolean {
  return (
    element.tagName === 'html' ||
    element.tagName === 'head' ||
    element.tagName === 'body'
  );
}

/**
 * 親要素（文書ノードは null）
 */
function parentElement(element: LintHtmlElement): LintHtmlElement | null {
  const parent = element.parentNode;
  if (parent === null || !('tagName' in parent)) {
    return null;
  }

  return parent;
}

/**
 * 枠の内側か
 */
function isInsideFrame(
  element: LintHtmlElement,
  frames: ReadonlySet<LintHtmlElement>,
): boolean {
  let current = parentElement(element);
  while (current !== null) {
    if (frames.has(current)) {
      return true;
    }
    current = parentElement(current);
  }

  return false;
}

/**
 * 枠の祖先ラッパーか
 */
function isAncestorOfFrame(
  element: LintHtmlElement,
  frames: readonly LintHtmlElement[],
): boolean {
  return frames.some((frame) => {
    let current = parentElement(frame);
    while (current !== null) {
      if (current === element) {
        return true;
      }
      current = parentElement(current);
    }

    return false;
  });
}

/**
 * html / articles 枠の外にページ本体があるか
 */
function htmlHasOutsideTopSectionMarkup(
  document: LintHtmlDocument,
  frames: readonly LintHtmlElement[],
): boolean {
  const frameSet = new Set(frames);
  let found = false;
  visitLintHtmlElements(document, (element) => {
    if (found || isDocumentWrapper(element) || frameSet.has(element)) {
      return;
    }
    if (
      isInsideFrame(element, frameSet) ||
      isAncestorOfFrame(element, frames)
    ) {
      return;
    }
    found = true;
  });

  return found;
}

/**
 * 領域内にスロットがあるか
 */
function regionHasSlot(root: LintHtmlElement, slotId: string): boolean {
  let found = false;
  visitLintHtmlElements(root, (element) => {
    const slot = element.attrs.find(
      (attr) => attr.name === 'data-shocotte-slot',
    );
    if (slot?.value === slotId) {
      found = true;
    }
  });

  return found;
}
