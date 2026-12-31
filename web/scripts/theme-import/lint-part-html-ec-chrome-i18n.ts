/**
 * EC view 部品の見出し・リード・戻りリンク i18n lint
 */
import { parseFragment } from 'parse5';
import { EC_VIEW_SLOT_IDS, isEcViewThemePartId } from './catalog-ec-parts';
import { THEME_I18N_KEY_ATTR } from './catalog-i18n-key';
import { collectThemeImportI18nKeysFromHtml } from './lint-part-html-i18n';
import { type LintHtmlElement } from './lint-part-html-tree';
import type { ThemeImportStrings } from './manifest';
import { discoverThemeImportRequiredLocales } from './theme-import-locales';
import { isThemeImportEcViewChromeHintText } from './theme-import-product-ui';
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
 * view スロット配下か
 *
 * @param element HTML 要素
 */
function isEcViewSlotElement(element: LintHtmlElement): boolean {
  const slotId = readAttr(element, 'data-shocotte-slot');

  return (
    slotId !== undefined &&
    (EC_VIEW_SLOT_IDS as readonly string[]).includes(slotId)
  );
}

/**
 * 要素直下の、製品クローム文言でもないテキスト違反を集める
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
    if (trimmed === '' || isThemeImportEcViewChromeHintText(trimmed)) {
      continue;
    }

    violations.push(
      themeImportViolation('i18n.ec_view_chrome_needs_product_ui', {
        fileName,
        keyword: trimmed.slice(0, 40),
      }),
    );
  }

  return violations;
}

/**
 * view スロットの外を検査する
 *
 * @param element HTML 要素
 * @param fileName ファイル名
 * @param violations 出力先
 */
function lintEcViewChromeElement(
  element: LintHtmlElement,
  fileName: string,
  violations: string[],
): void {
  if (isEcViewSlotElement(element)) {
    return;
  }

  violations.push(...collectChromeTextViolations(element, fileName));

  for (const child of element.childNodes) {
    if (!('tagName' in child)) {
      continue;
    }

    lintEcViewChromeElement(child as LintHtmlElement, fileName, violations);
  }
}

/**
 * i18n-key に製品同梱 locale が揃っているか
 *
 * @param html 部品 HTML
 * @param fileName ファイル名
 * @param strings manifest strings
 */
function lintEcViewChromeLocales(
  html: string,
  fileName: string,
  strings: ThemeImportStrings,
): string[] {
  const requiredLocales = discoverThemeImportRequiredLocales();
  const violations: string[] = [];

  for (const key of collectThemeImportI18nKeysFromHtml(html)) {
    const map = strings[key];
    if (map === undefined) {
      continue;
    }

    for (const locale of requiredLocales) {
      if ((map[locale] ?? '').trim() !== '') {
        continue;
      }

      violations.push(
        themeImportViolation('i18n.ec_view_chrome_missing_locale', {
          fileName,
          key,
          locale,
        }),
      );
    }
  }

  return violations;
}

/**
 * EC view 部品で、製品クローム文言でも i18n-key でもない直書きを拒否する
 *
 * view スロット内は対象外。i18n-key は strings に製品同梱 locale が揃っているときだけ通す
 *
 * @param options 部品 ID・HTML・ファイル名・manifest strings
 */
export function lintEcViewChromeI18nInHtml(options: {
  partId: string;
  html: string;
  fileName: string;
  manifestStrings?: ThemeImportStrings;
}): string[] {
  if (!isEcViewThemePartId(options.partId)) {
    return [];
  }

  const fragment = parseFragment(options.html);
  const violations: string[] = [];

  for (const child of fragment.childNodes) {
    if (!('tagName' in child)) {
      continue;
    }

    lintEcViewChromeElement(
      child as LintHtmlElement,
      options.fileName,
      violations,
    );
  }

  if (options.manifestStrings !== undefined) {
    violations.push(
      ...lintEcViewChromeLocales(
        options.html,
        options.fileName,
        options.manifestStrings,
      ),
    );
  }

  return violations;
}
