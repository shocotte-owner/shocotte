/**
 * list-map スロットのリンター（空コンテナ拒否・必須 bind）
 */
import { getThemePartById, type ThemePartId } from './catalog';
import { THEME_LIST_MAP_SLOT_BIND_REQUIREMENTS } from './catalog-list-map-snippets';
import { listDirectItemElements } from './convert-part-html-list-map';
import {
  listShocotteBindHrefKeysInSubtree,
  listShocotteBindKeysInSubtree,
  listShocotteBindSrcKeysInSubtree,
} from './lint-part-html-binds';
import {
  findShocotteSlotElementsInHtml,
  type LintHtmlElement,
} from './lint-part-html-tree';
import { themeImportViolation } from './violation-codes';

/**
 * list-map 1 行テンプレに必須 bind が揃っているか検証する
 *
 * @param options スロット ID・テンプレ要素・ラベル
 */
function lintListMapTemplateBindViolations(options: {
  fileName: string;
  slotId: string;
  templateRoot: LintHtmlElement;
}): string[] {
  const requirements =
    THEME_LIST_MAP_SLOT_BIND_REQUIREMENTS[options.slotId] ??
    THEME_LIST_MAP_SLOT_BIND_REQUIREMENTS.articles;
  const bindKeys = listShocotteBindKeysInSubtree(options.templateRoot);
  const bindHrefKeys = listShocotteBindHrefKeysInSubtree(options.templateRoot);
  const bindSrcKeys = listShocotteBindSrcKeysInSubtree(options.templateRoot);
  const violations: string[] = [];

  for (const bindKey of requirements.bindKeys) {
    if (!bindKeys.includes(bindKey)) {
      violations.push(
        themeImportViolation('list_map.missing_bind', {
          fileName: options.fileName,
          slotId: options.slotId,
          bindKey,
        }),
      );
    }
  }

  for (const bindHrefKey of requirements.bindHrefKeys) {
    if (!bindHrefKeys.includes(bindHrefKey)) {
      violations.push(
        themeImportViolation('list_map.missing_bind_href', {
          fileName: options.fileName,
          slotId: options.slotId,
          bindHrefKey,
        }),
      );
    }
  }

  for (const bindSrcKey of requirements.bindSrcKeys ?? []) {
    if (!bindSrcKeys.includes(bindSrcKey)) {
      violations.push(
        themeImportViolation('list_map.missing_bind_src', {
          fileName: options.fileName,
          slotId: options.slotId,
          bindKey: bindSrcKey,
        }),
      );
    }
  }

  return violations;
}

/**
 * list-map スロットに 1 行テンプレ（li / article）と必須 bind があるか検証する
 *
 * @param options 部品 ID・HTML・ラベル
 */
export function lintListMapSlotViolations(options: {
  partId: ThemePartId;
  html: string;
  fileName: string;
}): string[] {
  const part = getThemePartById(options.partId);
  const violations: string[] = [];

  for (const slot of part.slots) {
    if (slot.expansion !== 'list-map') {
      continue;
    }

    const slotElements = findShocotteSlotElementsInHtml(options.html, slot.id);
    for (const slotElement of slotElements) {
      const itemElements = listDirectItemElements(slotElement, slot.id);
      if (itemElements.length === 0) {
        violations.push(
          themeImportViolation('list_map.empty_template', {
            fileName: options.fileName,
            slotId: slot.id,
          }),
        );
        continue;
      }

      const templateRoot = itemElements[0];
      if (templateRoot === undefined) {
        violations.push(
          themeImportViolation('list_map.empty_template', {
            fileName: options.fileName,
            slotId: slot.id,
          }),
        );
        continue;
      }

      violations.push(
        ...lintListMapTemplateBindViolations({
          fileName: options.fileName,
          slotId: slot.id,
          templateRoot,
        }),
      );
    }
  }

  return violations;
}
