/**
 * 部品 HTML の i18n-key 要素変換
 */
import type { ThemeSlotExpansionMode } from './catalog-slot-expansion';
import {
  escapeJsxText,
  firstDirectElementChild,
  formatAttributeText,
  type HtmlElement,
  type HtmlTextNode,
} from './convert-part-html-elements';
import { themeImportProductUiJsxExpression } from './theme-import-product-ui';

/**
 * preserve 葉要素で i18n-key を slot より優先するか
 *
 * dynamic-inner 等の CMS 差し込みスロットは対象外。子要素がある preserve（ロゴ等）も構造を残す
 *
 * @param expansion スロット展開モード
 * @param element スロット要素
 * @param i18nKey data-shocotte-i18n-key 値
 */
export function shouldPreferI18nKeyOverPreserveSlot(
  expansion: ThemeSlotExpansionMode,
  element: HtmlElement,
  i18nKey: string | undefined,
): boolean {
  if (expansion !== 'preserve') {
    return false;
  }

  const key = i18nKey?.trim() ?? '';
  if (key === '') {
    return false;
  }

  return firstDirectElementChild(element) === null;
}

/**
 * テキストノードを JSX 行へ変換する（製品 t() / 通常エスケープ）
 *
 * @param node テキストノード
 */
export function convertThemePartTextNode(node: HtmlTextNode): string[] {
  const trimmed = node.value.trim();
  if (trimmed === '') {
    return [];
  }

  const productExpr = themeImportProductUiJsxExpression(trimmed);
  if (productExpr !== null) {
    return [productExpr];
  }

  return [escapeJsxText(node.value)];
}

/**
 * data-shocotte-i18n-key 付き要素を ts() 参照 JSX へ変換する
 *
 * @param element HTML 要素
 * @param slug テーマ slug
 * @param i18nKey manifest strings キー
 */
export function convertI18nKeyElementLines(
  element: HtmlElement,
  slug: string,
  i18nKey: string,
): string[] {
  const tag = element.tagName;
  const attrText = formatAttributeText(element, slug);

  return [`<${tag}${attrText}>{ts('${i18nKey}')}</${tag}>`];
}
