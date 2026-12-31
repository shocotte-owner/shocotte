/**
 * layout.shell の footer-link-columns スロット向け検証
 */
import { getThemePartById } from './catalog';
import {
  THEME_FOOTER_LINK_COLUMN_BIND_KEYS,
  THEME_FOOTER_LINK_ITEM_BIND_HREF_KEYS,
  THEME_FOOTER_LINK_ITEM_BIND_KEYS,
} from './catalog-list-map-snippets';
import { listFooterLinkColumnElements } from './convert-part-html-footer-columns';
import { listDirectItemElements } from './convert-part-html-list-map';
import {
  listShocotteBindHrefKeysInSubtree,
  listShocotteBindKeysInSubtree,
} from './lint-part-html-binds';
import {
  findShocotteSlotElementsInHtml,
  visitLintHtmlElements,
  type LintHtmlElement,
} from './lint-part-html-tree';
import { themeImportViolation } from './violation-codes';

/**
 * 必須 bind キーの欠落を violation に変換する
 *
 * @param options ファイル名・スロット ID・必須キー・実際のキー一覧
 */
function missingBindViolations(options: {
  fileName: string;
  slotId: string;
  requiredKeys: readonly string[];
  actualKeys: readonly string[];
  code:
    | 'footer_link_columns.missing_bind'
    | 'footer_link_columns.missing_bind_href';
  keyField: 'bindKey' | 'bindHrefKey';
}): string[] {
  const violations: string[] = [];

  for (const requiredKey of options.requiredKeys) {
    if (options.actualKeys.includes(requiredKey)) {
      continue;
    }

    violations.push(
      themeImportViolation(options.code, {
        fileName: options.fileName,
        slotId: options.slotId,
        [options.keyField]: requiredKey,
      }),
    );
  }

  return violations;
}

/**
 * リンク 1 件テンプレの bind を検証する
 *
 * @param options ファイル名・テンプレ要素
 */
function lintFooterLinkItemTemplateViolations(options: {
  fileName: string;
  templateRoot: LintHtmlElement;
}): string[] {
  return [
    ...missingBindViolations({
      fileName: options.fileName,
      slotId: 'footer-link-columns',
      requiredKeys: THEME_FOOTER_LINK_ITEM_BIND_KEYS,
      actualKeys: listShocotteBindKeysInSubtree(options.templateRoot),
      code: 'footer_link_columns.missing_bind',
      keyField: 'bindKey',
    }),
    ...missingBindViolations({
      fileName: options.fileName,
      slotId: 'footer-link-columns',
      requiredKeys: THEME_FOOTER_LINK_ITEM_BIND_HREF_KEYS,
      actualKeys: listShocotteBindHrefKeysInSubtree(options.templateRoot),
      code: 'footer_link_columns.missing_bind_href',
      keyField: 'bindHrefKey',
    }),
  ];
}

/**
 * 列テンプレに必須 bind が揃っているか検証する
 *
 * @param options ファイル名・列テンプレ要素
 */
function lintFooterLinkColumnTemplateViolations(options: {
  fileName: string;
  columnRoot: LintHtmlElement;
}): string[] {
  const violations = missingBindViolations({
    fileName: options.fileName,
    slotId: 'footer-link-column',
    requiredKeys: THEME_FOOTER_LINK_COLUMN_BIND_KEYS,
    actualKeys: listShocotteBindKeysInSubtree(options.columnRoot),
    code: 'footer_link_columns.missing_bind',
    keyField: 'bindKey',
  });

  const ulElements = findUlElementsInSubtree(options.columnRoot);
  const linkTemplates = ulElements.flatMap((ulElement) =>
    listDirectItemElements(ulElement),
  );

  if (linkTemplates.length === 0) {
    violations.push(
      themeImportViolation('footer_link_columns.empty_link_template', {
        fileName: options.fileName,
        slotId: 'footer-link-columns',
      }),
    );

    return violations;
  }

  const templateRoot = linkTemplates[0];
  if (templateRoot === undefined) {
    violations.push(
      themeImportViolation('footer_link_columns.empty_link_template', {
        fileName: options.fileName,
        slotId: 'footer-link-columns',
      }),
    );

    return violations;
  }

  violations.push(
    ...lintFooterLinkItemTemplateViolations({
      fileName: options.fileName,
      templateRoot,
    }),
  );

  return violations;
}

/**
 * サブツリー内の ul 要素を列挙する
 *
 * @param root 走査起点
 */
function findUlElementsInSubtree(root: LintHtmlElement): LintHtmlElement[] {
  const items: LintHtmlElement[] = [];

  visitLintHtmlElements(root, (element) => {
    if (element.tagName === 'ul') {
      items.push(element);
    }
  });

  return items;
}

/**
 * footer-link-columns スロットの二重 list-map 契約を検証する
 *
 * @param options HTML とラベル
 */
export function lintFooterLinkColumnsViolations(options: {
  html: string;
  fileName: string;
}): string[] {
  const part = getThemePartById('layout.shell');
  const slot = part.slots.find((entry) => entry.id === 'footer-link-columns');
  if (!slot) {
    return [];
  }

  const violations: string[] = [];
  const slotElements = findShocotteSlotElementsInHtml(
    options.html,
    'footer-link-columns',
  );

  for (const slotElement of slotElements) {
    const columnElements = listFooterLinkColumnElements(slotElement);
    if (columnElements.length === 0) {
      violations.push(
        themeImportViolation('footer_link_columns.empty_template', {
          fileName: options.fileName,
          slotId: 'footer-link-columns',
        }),
      );
      continue;
    }

    const columnRoot = columnElements[0];
    if (columnRoot === undefined) {
      violations.push(
        themeImportViolation('footer_link_columns.empty_template', {
          fileName: options.fileName,
          slotId: 'footer-link-columns',
        }),
      );
      continue;
    }

    violations.push(
      ...lintFooterLinkColumnTemplateViolations({
        fileName: options.fileName,
        columnRoot,
      }),
    );
  }

  return violations;
}
