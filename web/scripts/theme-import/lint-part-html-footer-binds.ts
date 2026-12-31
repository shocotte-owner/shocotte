/**
 * layout.shell の footer スロット向け CMS bind 検証
 */
import { THEME_LAYOUT_FOOTER_REQUIRED_BIND_KEYS } from './catalog-list-map-snippets';
import { listShocotteBindKeysInSubtree } from './lint-part-html-binds';
import { findShocotteSlotElementsInHtml } from './lint-part-html-tree';
import { themeImportViolation } from './violation-codes';

/**
 * footer スロットに公開フッター設定用 bind が揃っているか検証する
 *
 * @param options HTML とラベル
 */
export function lintLayoutFooterBindViolations(options: {
  html: string;
  fileName: string;
}): string[] {
  const footerElements = findShocotteSlotElementsInHtml(options.html, 'footer');
  if (footerElements.length === 0) {
    return [];
  }

  const violations: string[] = [];

  for (const footerElement of footerElements) {
    const bindKeys = listShocotteBindKeysInSubtree(footerElement);

    for (const bindKey of THEME_LAYOUT_FOOTER_REQUIRED_BIND_KEYS) {
      if (!bindKeys.includes(bindKey)) {
        violations.push(
          themeImportViolation('layout.footer_missing_bind', {
            fileName: options.fileName,
            bindKey,
          }),
        );
      }
    }
  }

  return violations;
}
