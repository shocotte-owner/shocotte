/**
 * layout.shell のヘッダー動的クローム（言語切替・会員導線）向け検証
 */
import {
  findShocotteSlotElementsInHtml,
  visitLintHtmlElements,
  type LintHtmlElement,
} from './lint-part-html-tree';
import { themeImportViolation } from './violation-codes';

/**
 * class 属性にトークンが含まれるか
 *
 * @param element HTML 要素
 * @param token class トークン
 */
function elementClassIncludes(
  element: LintHtmlElement,
  token: string,
): boolean {
  const classAttr = element.attrs.find((attr) => attr.name === 'class');
  if (!classAttr?.value) {
    return false;
  }

  return classAttr.value.split(/\s+/).includes(token);
}

/**
 * 要素配下に class トークンを含む子があるか
 *
 * @param element 走査ルート
 * @param token class トークン
 */
function subtreeIncludesClassToken(
  element: LintHtmlElement,
  token: string,
): boolean {
  let found = false;

  visitLintHtmlElements(element, (el) => {
    if (elementClassIncludes(el, token)) {
      found = true;
    }
  });

  return found;
}

/**
 * slot 要素が header 内にあるか
 *
 * @param html 部品 HTML
 * @param slotId スロット ID
 */
function isSlotInsideHeader(html: string, slotId: string): boolean {
  const headerMatch = html.match(/<header[\s>][\s\S]*?<\/header>/i);
  if (!headerMatch) {
    return false;
  }

  return new RegExp(`data-shocotte-slot=["']${slotId}["']`).test(
    headerMatch[0],
  );
}

/**
 * layout.shell のヘッダー動的クローム契約を検証する
 *
 * @param options HTML・ファイル名
 */
export function lintLayoutShellHeaderChromeViolations(options: {
  html: string;
  fileName: string;
}): string[] {
  const violations: string[] = [];

  if (!/<header[\s>]/.test(options.html)) {
    return violations;
  }

  if (!isSlotInsideHeader(options.html, 'header-extras')) {
    violations.push(
      themeImportViolation('layout.missing_header_extras', {
        fileName: options.fileName,
        slotId: 'header-extras',
      }),
    );
  }

  for (const slotId of ['header-extras', 'user-menu'] as const) {
    const elements = findShocotteSlotElementsInHtml(options.html, slotId);
    for (const element of elements) {
      if (!elementClassIncludes(element, 'shrink-0')) {
        violations.push(
          themeImportViolation('layout.header_chrome_missing_shrink', {
            fileName: options.fileName,
            slotId,
          }),
        );
      }
    }
  }

  const userMenuElements = findShocotteSlotElementsInHtml(
    options.html,
    'user-menu',
  );
  for (const element of userMenuElements) {
    if (!subtreeIncludesClassToken(element, 'whitespace-nowrap')) {
      violations.push(
        themeImportViolation('layout.user_menu_placeholder_narrow', {
          fileName: options.fileName,
          slotId: 'user-menu',
        }),
      );
    }
  }

  return violations;
}
