/**
 * 部品 HTML の i18n lint（製品キーワード・i18n-key 結び）
 */
import { parseFragment } from 'parse5';
import {
  THEME_I18N_KEY_ATTR,
  THEME_IMPORT_PRODUCT_UI_STRING_HINTS,
} from './catalog-i18n-key';
import {
  visitLintHtmlElements,
  type LintHtmlElement,
} from './lint-part-html-tree';
import type { ThemeImportStrings } from './manifest';
import { themeImportViolation } from './violation-codes';

/**
 * 要素の data-shocotte-i18n-key 値を返す
 *
 * @param element HTML 要素
 */
function readI18nKey(element: LintHtmlElement): string | undefined {
  return element.attrs.find((attr) => attr.name === THEME_I18N_KEY_ATTR)?.value;
}

/**
 * テキストノードから可視文字列を集める
 *
 * @param html 部品 HTML
 */
function collectVisibleTextSegments(html: string): string[] {
  const fragment = parseFragment(html);
  const segments: string[] = [];

  visitLintHtmlElements(fragment, (element) => {
    for (const child of element.childNodes) {
      if (child.nodeName !== '#text' || !('value' in child)) {
        continue;
      }

      const trimmed = child.value.trim();
      if (trimmed !== '') {
        segments.push(trimmed);
      }
    }
  });

  return segments;
}

/**
 * 部品 HTML 内の data-shocotte-i18n-key を列挙する
 *
 * @param html 部品 HTML
 */
export function collectThemeImportI18nKeysFromHtml(html: string): string[] {
  const fragment = parseFragment(html);
  const keys: string[] = [];

  visitLintHtmlElements(fragment, (element) => {
    const key = readI18nKey(element);
    if (key !== undefined && key.trim() !== '') {
      keys.push(key.trim());
    }
  });

  return keys;
}

/**
 * 製品共有文言の直書きを検出する
 *
 * @param html 部品 HTML
 * @param fileName ファイル名
 */
export function lintProductUiKeywordsInHtml(
  html: string,
  fileName: string,
): string[] {
  const violations: string[] = [];
  const segments = collectVisibleTextSegments(html);

  for (const segment of segments) {
    for (const hint of THEME_IMPORT_PRODUCT_UI_STRING_HINTS) {
      if (segment.includes(hint)) {
        violations.push(
          themeImportViolation('i18n.product_ui_keyword_in_html', {
            fileName,
            keyword: hint,
          }),
        );
      }
    }
  }

  return violations;
}

/**
 * 変換済み JSX の i18n lint（製品キーワード残存）
 *
 * @param jsx 変換済み JSX
 * @param label 部品ラベル
 */
export function lintProductUiKeywordsInJsx(
  jsx: string,
  label: string,
): string[] {
  const violations: string[] = [];

  for (const hint of THEME_IMPORT_PRODUCT_UI_STRING_HINTS) {
    if (jsx.includes(hint)) {
      violations.push(
        themeImportViolation('i18n.product_ui_keyword_in_emit', {
          fileName: label,
          keyword: hint,
        }),
      );
    }
  }

  return violations;
}

/** page.article-list で拒否する運用正キー（CMS 親 Page へ寄せる） */
const ARTICLE_LIST_FORBIDDEN_OPERATIONAL_I18N_KEYS = [
  'articleList.title',
  'articleList.lead',
] as const;

/**
 * 記事一覧部品で見出し・リード用 i18n-key を拒否する
 *
 * @param html 部品 HTML
 * @param fileName ファイル名
 */
export function lintArticleListOperationalI18nKeysInHtml(
  html: string,
  fileName: string,
): string[] {
  const violations: string[] = [];
  const keys = collectThemeImportI18nKeysFromHtml(html);

  for (const key of keys) {
    if (
      (
        ARTICLE_LIST_FORBIDDEN_OPERATIONAL_I18N_KEYS as readonly string[]
      ).includes(key)
    ) {
      violations.push(
        themeImportViolation('i18n.article_list_operational_key', {
          fileName,
          key,
        }),
      );
    }
  }

  return violations;
}

/**
 * i18n-key が manifest strings に存在するか検証する
 *
 * @param html 部品 HTML
 * @param fileName ファイル名
 * @param strings manifest strings
 */
export function lintI18nKeysInHtml(
  html: string,
  fileName: string,
  strings: ThemeImportStrings | undefined,
): string[] {
  const keys = collectThemeImportI18nKeysFromHtml(html);
  if (keys.length === 0) {
    return [];
  }

  const violations: string[] = [];
  if (strings === undefined) {
    for (const key of keys) {
      violations.push(
        themeImportViolation('i18n.key_without_manifest_strings', {
          fileName,
          key,
        }),
      );
    }

    return violations;
  }

  for (const key of keys) {
    if (strings[key] === undefined) {
      violations.push(
        themeImportViolation('i18n.missing_strings_key', {
          fileName,
          key,
        }),
      );
    }
  }

  return violations;
}
