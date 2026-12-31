/**
 * page.form の form-view スロット向け検証
 */
import { THEME_FORM_PART_ROW_BIND_KEYS } from './catalog-list-map-snippets';
import { listFormPartRowElements } from './convert-part-html-form-view';
import { listShocotteBindKeysInSubtree } from './lint-part-html-binds';
import {
  findShocotteSlotElementsInHtml,
  visitLintHtmlElements,
  type LintHtmlElement,
} from './lint-part-html-tree';
import { themeImportViolation } from './violation-codes';

/**
 * form-part-row テンプレに必須 bind / スロットがあるか検証する
 *
 * @param options ファイル名・行テンプレ要素
 */
function lintFormPartRowTemplateViolations(options: {
  fileName: string;
  templateRoot: LintHtmlElement;
}): string[] {
  const violations: string[] = [];
  const bindKeys = listShocotteBindKeysInSubtree(options.templateRoot);

  for (const bindKey of THEME_FORM_PART_ROW_BIND_KEYS) {
    if (!bindKeys.includes(bindKey)) {
      violations.push(
        themeImportViolation('form_view.missing_bind', {
          fileName: options.fileName,
          slotId: 'form-view',
          bindKey,
        }),
      );
    }
  }

  const fieldSlots: LintHtmlElement[] = [];
  visitLintHtmlElements(options.templateRoot, (element) => {
    const slotAttr = element.attrs.find(
      (attr) => attr.name === 'data-shocotte-slot',
    );
    if (slotAttr?.value === 'form-part-field') {
      fieldSlots.push(element);
    }
  });
  if (fieldSlots.length === 0) {
    violations.push(
      themeImportViolation('form_view.missing_part_field', {
        fileName: options.fileName,
        slotId: 'form-view',
      }),
    );
  }

  return violations;
}

/**
 * form-view スロットのフィールド行テンプレ契約を検証する
 *
 * @param options HTML とラベル
 */
export function lintFormViewViolations(options: {
  html: string;
  fileName: string;
}): string[] {
  const violations: string[] = [];
  const slotElements = findShocotteSlotElementsInHtml(
    options.html,
    'form-view',
  );

  for (const slotElement of slotElements) {
    const rowElements = listFormPartRowElements(slotElement);
    if (rowElements.length === 0) {
      continue;
    }

    const templateRoot = rowElements[0];
    if (templateRoot === undefined) {
      violations.push(
        themeImportViolation('form_view.empty_row_template', {
          fileName: options.fileName,
          slotId: 'form-view',
        }),
      );
      continue;
    }

    violations.push(
      ...lintFormPartRowTemplateViolations({
        fileName: options.fileName,
        templateRoot,
      }),
    );
  }

  return violations;
}
