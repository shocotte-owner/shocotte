/**
 * フェーズ 7: 部品 HTML を JSX 本文へ決定的に変換する（構造保持 codegen）
 */
import { parseFragment, type DefaultTreeAdapterTypes } from 'parse5';
import {
  getThemePartById,
  type ThemePartId,
  type ThemePartSlotDefinition,
} from './catalog';
import { isMemberThemePartId } from './catalog-member-parts';
import {
  convertBoundElement,
  wrapBindSrcElementLines,
} from './convert-part-html-bind-wrap';
import { type ThemePartConvertContext } from './convert-part-html-context';
import {
  buildFormViewJsxExpression,
  formatAttributeText,
  isTokenOnlyElement,
  readBindKey,
  readI18nKey,
  readSlotId,
  shouldOmitEmptyHiddenElement,
  wrapElementWithChildren,
  type HtmlElement,
  type HtmlTextNode,
} from './convert-part-html-elements';
import {
  convertFormPartFieldPlaceholderWrapper,
  isFormPartFieldPlaceholderWrapper,
} from './convert-part-html-form-view';
import { maybeWrapHomeArticlesTopSection } from './convert-part-html-home-top';
import {
  convertI18nKeyElementLines,
  convertThemePartTextNode,
  shouldPreferI18nKeyOverPreserveSlot,
} from './convert-part-html-i18n';
import { matchSlotExpansion } from './convert-part-html-slot-expand';
import { lintThemePartHtml } from './lint-part-html';
import type { ThemeImportStrings } from './manifest';
import { normalizeMemberPartFormViewWrappers } from './normalize-member-part-form-wrapper';

/** parse5 ツリーノード */
type Node = DefaultTreeAdapterTypes.Node;

/**
 * 部品 HTML 変換時のリンター違反
 */
export class ThemePartConvertError extends Error {
  /**
   * リンター違反一覧で例外を組み立てる
   *
   * @param violations リンター違反メッセージ一覧
   */
  constructor(public readonly violations: string[]) {
    super(violations.join('\n'));
    this.name = 'ThemePartConvertError';
  }
}

/**
 * 部品 HTML を JSX 本文文字列へ変換する
 *
 * @param options slug・部品 ID・HTML 本文
 */
export function convertThemePartHtml(options: {
  slug: string;
  partId: ThemePartId;
  html: string;
  skipLint?: boolean;
  manifestStrings?: ThemeImportStrings;
  formViewJsxExpression?: string;
  formViewComponentRef?: string;
}): string {
  const partHtml = isMemberThemePartId(options.partId)
    ? normalizeMemberPartFormViewWrappers(options.html)
    : options.html;

  if (!options.skipLint) {
    const lint = lintThemePartHtml({
      slug: options.slug,
      partId: options.partId,
      html: partHtml,
      manifestStrings: options.manifestStrings,
    });
    if (lint.violations.length > 0) {
      throw new ThemePartConvertError(lint.violations);
    }
  }

  getThemePartById(options.partId);
  const fragment = parseFragment(partHtml);
  const ctx: ThemePartConvertContext = {
    formViewJsxExpression:
      options.formViewJsxExpression ??
      (options.partId === 'page.form'
        ? buildFormViewJsxExpression(options.html)
        : undefined),
    formViewComponentRef: options.formViewComponentRef,
  };
  const lines = fragment.childNodes
    .flatMap((node) => convertNode(node, options.partId, options.slug, ctx))
    .filter((line) => line.length > 0);

  return lines.join('\n');
}

/**
 * スロット定義を部品 ID と slot ID から取得する
 *
 * @param partId 部品 ID
 * @param slotId スロット ID
 */
function getSlotDefinition(
  partId: ThemePartId,
  slotId: string,
): ThemePartSlotDefinition | undefined {
  return getThemePartById(partId).slots.find((slot) => slot.id === slotId);
}

/**
 * スロット付き要素を JSX へ変換する（preserve 葉 + i18n-key は ts 優先）
 *
 * @param element HTML 要素
 * @param slug テーマ slug
 * @param slot スロット定義
 * @param partId 部品 ID
 * @param trimmedI18nKey 正規化済み i18n-key（空可）
 * @param ctx
 */
function convertSlottedElement(
  element: HtmlElement,
  slug: string,
  slot: ThemePartSlotDefinition,
  partId: ThemePartId,
  trimmedI18nKey: string,
  ctx?: ThemePartConvertContext,
): string[] {
  if (
    shouldPreferI18nKeyOverPreserveSlot(slot.expansion, element, trimmedI18nKey)
  ) {
    return convertI18nKeyElementLines(element, slug, trimmedI18nKey);
  }

  return matchSlotExpansion(
    element,
    slug,
    slot,
    partId,
    convertElementNode,
    convertNode,
    ctx,
  );
}

/**
 * ノードを JSX 行へ変換する
 *
 * @param node parse5 ノード
 * @param partId 部品 ID
 * @param slug テーマ slug
 * @param ctx
 */
function convertNode(
  node: Node,
  partId: ThemePartId,
  slug: string,
  ctx?: ThemePartConvertContext,
): string[] {
  if (node.nodeName === '#comment') {
    return [];
  }

  if (node.nodeName === '#text') {
    return convertThemePartTextNode(node as HtmlTextNode);
  }

  return convertElementNode(node as HtmlElement, partId, slug, ctx);
}

/**
 * 既知スロットがあれば JSX を返し、無ければ null
 *
 * @param element HTML 要素
 * @param partId 部品 ID
 * @param slug テーマ slug
 * @param trimmedI18nKey 正規化済み i18n-key
 * @param ctx
 */
function tryConvertKnownSlot(
  element: HtmlElement,
  partId: ThemePartId,
  slug: string,
  trimmedI18nKey: string,
  ctx?: ThemePartConvertContext,
): string[] | null {
  const slotId = readSlotId(element);
  if (!slotId) {
    return null;
  }

  const slot = getSlotDefinition(partId, slotId);
  if (!slot) {
    return null;
  }

  return maybeWrapHomeArticlesTopSection(
    partId,
    element,
    convertSlottedElement(element, slug, slot, partId, trimmedI18nKey, ctx),
  );
}

/**
 * 要素ノードを JSX 行へ変換する
 *
 * @param element HTML 要素
 * @param partId 部品 ID
 * @param slug テーマ slug
 * @param ctx
 */
function convertElementNode(
  element: HtmlElement,
  partId: ThemePartId,
  slug: string,
  ctx?: ThemePartConvertContext,
): string[] {
  if (isTokenOnlyElement(element)) {
    return [];
  }

  const bindKey = readBindKey(element);
  if (bindKey) {
    return convertBoundElement(element, slug, bindKey);
  }

  const trimmedI18nKey = readI18nKey(element)?.trim() ?? '';
  const slotted = tryConvertKnownSlot(
    element,
    partId,
    slug,
    trimmedI18nKey,
    ctx,
  );
  if (slotted !== null) {
    return slotted;
  }

  if (isFormPartFieldPlaceholderWrapper(element)) {
    return convertFormPartFieldPlaceholderWrapper(element, partId);
  }

  if (trimmedI18nKey !== '') {
    return convertI18nKeyElementLines(element, slug, trimmedI18nKey);
  }

  const tag = element.tagName;
  const attrText = formatAttributeText(element, slug);
  const childLines = element.childNodes.flatMap((child) =>
    convertNode(child, partId, slug, ctx),
  );

  if (childLines.length === 0 && shouldOmitEmptyHiddenElement(element)) {
    return [];
  }

  const lines = wrapBindSrcElementLines(
    element,
    wrapElementWithChildren(tag, attrText, childLines),
  );

  return maybeWrapHomeArticlesTopSection(partId, element, lines);
}
