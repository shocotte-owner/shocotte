/**
 * page.home の articles 枠クローム（見出し等）の i18n lint
 */
import { parseFragment } from 'parse5';
import { THEME_I18N_KEY_ATTR } from './catalog-i18n-key';
import {
  visitLintHtmlElements,
  type LintHtmlElement,
} from './lint-part-html-tree';
import { isThemeImportProductUiHintText } from './theme-import-product-ui';
import { themeImportViolation } from './violation-codes';

/**
 * 要素の属性値を返す
 *
 * @param element HTML 要素
 * @param name 属性名
 */
function readAttr(element: LintHtmlElement, name: string): string | undefined {
  return element.attrs.find((attr) => attr.name === name)?.value;
}

/**
 * articles 枠ルート要素を列挙する
 *
 * @param html 部品 HTML
 */
function listArticlesTopSectionRoots(html: string): LintHtmlElement[] {
  const fragment = parseFragment(html);
  const roots: LintHtmlElement[] = [];

  visitLintHtmlElements(fragment, (element) => {
    if (readAttr(element, 'data-shocotte-top-section') === 'articles') {
      roots.push(element);
    }
  });

  return roots;
}

/**
 * 要素直下の、製品文言でもないテキスト違反を集める
 *
 * @param element HTML 要素
 * @param fileName ファイル名
 */
function collectChromeTextViolations(
  element: LintHtmlElement,
  fileName: string,
): string[] {
  const i18nKey = readAttr(element, THEME_I18N_KEY_ATTR)?.trim();
  if (i18nKey !== undefined && i18nKey !== '') {
    return [];
  }

  const violations: string[] = [];
  for (const child of element.childNodes) {
    if (child.nodeName !== '#text' || !('value' in child)) {
      continue;
    }

    const trimmed = child.value.trim();
    if (trimmed === '' || isThemeImportProductUiHintText(trimmed)) {
      continue;
    }

    violations.push(
      themeImportViolation('i18n.home_articles_chrome_needs_key', {
        fileName,
        keyword: trimmed.slice(0, 40),
      }),
    );
  }

  return violations;
}

/**
 * articles 枠内のクローム要素を検査する（list-map スロット配下は除外）
 *
 * @param root articles top-section 要素
 * @param fileName ファイル名
 * @param insideListMap 現在 list-map 内か
 * @param violations 出力先
 */
function lintArticlesChromeElement(
  root: LintHtmlElement,
  fileName: string,
  insideListMap: boolean,
  violations: string[],
): void {
  const slotId = readAttr(root, 'data-shocotte-slot');
  const nextInsideListMap = insideListMap || slotId === 'articles';

  if (!nextInsideListMap) {
    violations.push(...collectChromeTextViolations(root, fileName));
  }

  for (const child of root.childNodes) {
    if (!('tagName' in child)) {
      continue;
    }

    lintArticlesChromeElement(
      child as LintHtmlElement,
      fileName,
      nextInsideListMap,
      violations,
    );
  }
}

/**
 * page.home の articles 枠で、製品文言でも i18n-key でもない直書きを拒否する
 *
 * list-map（data-shocotte-slot="articles"）内のサンプルは対象外。
 * 製品共有文言（「すべて見る →」等）は convert が t() に写すので許可。
 *
 * @param html 部品 HTML
 * @param fileName ファイル名
 */
export function lintHomeArticlesChromeI18nInHtml(
  html: string,
  fileName: string,
): string[] {
  const violations: string[] = [];

  for (const root of listArticlesTopSectionRoots(html)) {
    lintArticlesChromeElement(root, fileName, false, violations);
  }

  return violations;
}
