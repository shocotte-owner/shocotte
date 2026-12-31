/**
 * 部品 HTML の data-shocotte-bind 検証
 */
import { parse } from 'parse5';
import {
  isKnownThemeBindHrefKey,
  isKnownThemeBindKey,
  isKnownThemeBindSrcKey,
} from './catalog-binds';
import {
  type LintHtmlElement,
  visitLintHtmlElements,
} from './lint-part-html-tree';
import { themeImportViolation } from './violation-codes';

export type { LintHtmlElement } from './lint-part-html-tree';

/**
 * HTML から data-shocotte-bind 属性値を列挙する
 *
 * @param html 部品 HTML
 */
export function listShocotteBindKeysFromHtml(html: string): string[] {
  const document = parse(html);
  const bindKeys: string[] = [];

  visitLintHtmlElements(document, (element) => {
    const bindAttr = element.attrs.find(
      (attr) => attr.name === 'data-shocotte-bind',
    );
    if (bindAttr?.value) {
      bindKeys.push(bindAttr.value);
    }
  });

  return bindKeys;
}

/**
 * HTML から data-shocotte-bind-href 属性値を列挙する
 *
 * @param html 部品 HTML
 */
export function listShocotteBindHrefKeysFromHtml(html: string): string[] {
  const document = parse(html);
  const bindKeys: string[] = [];

  visitLintHtmlElements(document, (element) => {
    const bindAttr = element.attrs.find(
      (attr) => attr.name === 'data-shocotte-bind-href',
    );
    if (bindAttr?.value) {
      bindKeys.push(bindAttr.value);
    }
  });

  return bindKeys;
}

/**
 * HTML から data-shocotte-bind-src 属性値を列挙する
 *
 * @param html 部品 HTML
 */
export function listShocotteBindSrcKeysFromHtml(html: string): string[] {
  const document = parse(html);
  const bindKeys: string[] = [];

  visitLintHtmlElements(document, (element) => {
    const bindAttr = element.attrs.find(
      (attr) => attr.name === 'data-shocotte-bind-src',
    );
    if (bindAttr?.value) {
      bindKeys.push(bindAttr.value);
    }
  });

  return bindKeys;
}

/**
 * bind / bind-href の未知キーを検出する
 *
 * @param options HTML とラベル
 */
export function lintBindKeyViolations(options: {
  html: string;
  fileName: string;
}): string[] {
  const violations: string[] = [];

  for (const bindKey of listShocotteBindKeysFromHtml(options.html)) {
    if (!isKnownThemeBindKey(bindKey)) {
      violations.push(
        themeImportViolation('bind.unknown', {
          fileName: options.fileName,
          bindKey,
        }),
      );
    }
  }

  for (const bindHrefKey of listShocotteBindHrefKeysFromHtml(options.html)) {
    if (!isKnownThemeBindHrefKey(bindHrefKey)) {
      violations.push(
        themeImportViolation('bind_href.unknown', {
          fileName: options.fileName,
          bindHrefKey,
        }),
      );
    }
  }

  for (const bindSrcKey of listShocotteBindSrcKeysFromHtml(options.html)) {
    if (!isKnownThemeBindSrcKey(bindSrcKey)) {
      violations.push(
        themeImportViolation('bind_src.unknown', {
          fileName: options.fileName,
          bindKey: bindSrcKey,
        }),
      );
    }
  }

  return violations;
}

/**
 * 要素サブツリー内の data-shocotte-bind 属性値を列挙する
 *
 * @param root 走査ルート要素
 */
export function listShocotteBindKeysInSubtree(root: LintHtmlElement): string[] {
  const bindKeys: string[] = [];

  visitLintHtmlElements(root, (element) => {
    const bindAttr = element.attrs.find(
      (attr) => attr.name === 'data-shocotte-bind',
    );
    if (bindAttr?.value) {
      bindKeys.push(bindAttr.value);
    }
  });

  return bindKeys;
}

/**
 * 要素サブツリー内の data-shocotte-bind-href 属性値を列挙する
 *
 * @param root 走査ルート要素
 */
export function listShocotteBindHrefKeysInSubtree(
  root: LintHtmlElement,
): string[] {
  const bindHrefKeys: string[] = [];

  visitLintHtmlElements(root, (element) => {
    const bindAttr = element.attrs.find(
      (attr) => attr.name === 'data-shocotte-bind-href',
    );
    if (bindAttr?.value) {
      bindHrefKeys.push(bindAttr.value);
    }
  });

  return bindHrefKeys;
}

/**
 * 要素サブツリー内の data-shocotte-bind-src 属性値を列挙する
 *
 * @param root 走査ルート要素
 */
export function listShocotteBindSrcKeysInSubtree(
  root: LintHtmlElement,
): string[] {
  const bindSrcKeys: string[] = [];

  visitLintHtmlElements(root, (element) => {
    const bindAttr = element.attrs.find(
      (attr) => attr.name === 'data-shocotte-bind-src',
    );
    if (bindAttr?.value) {
      bindSrcKeys.push(bindAttr.value);
    }
  });

  return bindSrcKeys;
}
