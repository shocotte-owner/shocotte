/**
 * スロット展開モードごとの JSX 組み立て（preserve 葉 + i18n は呼び出し側）
 */
import { type DefaultTreeAdapterTypes } from 'parse5';
import { match } from 'ts-pattern';
import type { ThemePartId, ThemePartSlotDefinition } from './catalog';
import { type ThemePartConvertContext } from './convert-part-html-context';
import { convertEcProductMediaSlot } from './convert-part-html-ec-media';
import {
  firstDirectElementChild,
  formatAttributeText,
  formatAttributeTextWithoutHref,
  indentLines,
  readClassName,
  shouldOmitEmptyHiddenElement,
  VOID_HTML_ELEMENTS,
  wrapElementWithChildren,
  wrapPreservedOuterElement,
  type HtmlElement,
} from './convert-part-html-elements';
import { convertFooterLinkColumnsSlot } from './convert-part-html-footer-columns';
import {
  convertFormPartFieldSlot,
  convertFormViewSlot,
} from './convert-part-html-form-view';
import { convertHtmlBodySlot } from './convert-part-html-home-top';
import { convertListMapSlot } from './convert-part-html-list-map';
import {
  userMenuPlaceholderShowsRegister,
  withUserMenuGuestShowRegister,
} from './convert-part-html-user-menu';

/** parse5 ツリーノード */
type Node = DefaultTreeAdapterTypes.Node;

/** 子要素変換（list-map / form-view 等から再帰） */
export type ConvertThemePartElementFn = (
  element: HtmlElement,
  partId: ThemePartId,
  slug: string,
  ctx?: ThemePartConvertContext,
) => string[];

/** 子ノード変換（preserve 再帰） */
export type ConvertThemePartNodeFn = (
  node: Node,
  partId: ThemePartId,
  slug: string,
  ctx?: ThemePartConvertContext,
) => string[];

/**
 * スロット展開モードに応じて JSX を組み立てる
 *
 * @param element HTML 要素
 * @param slug テーマ slug
 * @param slot スロット定義
 * @param partId 部品 ID
 * @param convertElement 子要素変換
 * @param convertNode 子ノード変換
 * @param ctx 変換コンテキスト
 */
export function matchSlotExpansion(
  element: HtmlElement,
  slug: string,
  slot: ThemePartSlotDefinition,
  partId: ThemePartId,
  convertElement: ConvertThemePartElementFn,
  convertNode: ConvertThemePartNodeFn,
  ctx?: ThemePartConvertContext,
): string[] {
  const expansion = slot.expansion;
  const expression = slot.jsxExpression.trim();

  if (expansion === 'component') {
    return [expression];
  }

  if (expansion === 'preserve') {
    return convertPreserveSlotElement(element, slug, partId, convertNode, ctx);
  }

  if (expansion === 'dynamic-inner') {
    return convertDynamicInnerSlot(element, slug, slot, expression, partId);
  }

  if (expansion === 'html-body') {
    return convertHtmlBodySlot(
      element,
      slug,
      slot.id,
      slot.jsxExpression.trim(),
    );
  }

  if (expansion === 'list-map') {
    return convertListMapSlot(element, slug, slot, (item) =>
      convertElement(item, partId, slug, ctx),
    );
  }

  if (expansion === 'footer-columns-map') {
    return convertFooterLinkColumnsSlot(
      element,
      slug,
      partId,
      (child, childPartId, childSlug) =>
        convertElement(child, childPartId, childSlug, ctx),
    );
  }

  if (expansion === 'form-view-map') {
    return convertFormViewSlot(
      element,
      slug,
      partId,
      slot,
      ctx?.formViewComponentRef,
      ctx?.formViewJsxExpression,
      (child, childPartId, childSlug) =>
        convertElement(child, childPartId, childSlug, ctx),
    );
  }

  return [expression];
}

/**
 * dynamic-inner スロットを JSX へ変換する
 *
 * @param element スロット要素
 * @param slug テーマ slug
 * @param slot スロット定義
 * @param expression カタログ JSX
 * @param partId 部品 ID
 */
function convertDynamicInnerSlot(
  element: HtmlElement,
  slug: string,
  slot: ThemePartSlotDefinition,
  expression: string,
  partId: ThemePartId,
): string[] {
  if (slot.id === 'form-part-field') {
    return convertFormPartFieldSlot(element, expression);
  }

  if (slot.id === 'user-menu') {
    return convertUserMenuInnerSlot(element, slug, expression);
  }

  if (slot.id === 'article-back') {
    return convertArticleBackSlot(element, slug);
  }

  if (slot.id === 'breadcrumb') {
    return convertBreadcrumbSlot(element, slug);
  }

  if (slot.id === 'pagination') {
    return convertPaginationSlot(element, slug, partId);
  }

  if (slot.id === 'product-media') {
    return convertEcProductMediaSlot(element, slug);
  }

  if (slot.id === 'campaign-banner') {
    return convertEcCampaignBannerSlot(element);
  }

  return convertInnerExpressionSlot(element, slug, expression, {
    omitWhenExpression: slot.omitWhenExpression,
    jsxAttributeExpressions: slot.jsxAttributeExpressions,
  });
}

/**
 * キャンペーンバナー枠を製品部品へ替える。期間外は部品が何も出さない
 *
 * @param element 見た目 class を持つ要素
 */
function convertEcCampaignBannerSlot(element: HtmlElement): string[] {
  return [
    `<PublicEcCampaignBanner className=${JSON.stringify(readClassName(element))} />`,
  ];
}

/**
 * 一覧へ戻るは Link + backHref / backLabel（見た目 class は部品 HTML）
 *
 * @param element article-back スロット要素
 * @param slug テーマ slug
 */
function convertArticleBackSlot(element: HtmlElement, slug: string): string[] {
  return wrapElementWithChildren(
    'Link',
    ` href={backHref}${formatAttributeTextWithoutHref(element, slug)}`,
    ['← {backLabel}'],
  );
}

/**
 * パンくずは SiteBreadcrumb + breadcrumbItems（見た目 class は部品 HTML。URL 追従は SiteBreadcrumb）
 *
 * @param element breadcrumb スロット要素
 * @param slug テーマ slug
 */
function convertBreadcrumbSlot(element: HtmlElement, slug: string): string[] {
  const classOnly: HtmlElement = {
    ...element,
    attrs: element.attrs.filter((attr) => attr.name.toLowerCase() === 'class'),
  };
  const attrText = formatAttributeText(classOnly, slug);

  return [`<SiteBreadcrumb items={breadcrumbItems}${attrText} />`];
}

/**
 * ページ送りは PublicPagination（見た目 class は部品 HTML。中身は製品）
 *
 * @param element pagination スロット要素
 * @param slug テーマ slug
 * @param partId 部品 ID（EC 一覧は products、記事一覧／ハブは articles）
 */
function convertPaginationSlot(
  element: HtmlElement,
  slug: string,
  partId: ThemePartId,
): string[] {
  const classOnly: HtmlElement = {
    ...element,
    attrs: element.attrs.filter((attr) => attr.name.toLowerCase() === 'class'),
  };
  const attrText = formatAttributeText(classOnly, slug);
  const paginator = match(partId)
    .with('page.ec-product-list', () => 'products')
    .otherwise(() => 'articles');

  return [
    `<PublicPagination listPath={listPath} paginator={${paginator}} locale={publicI18n} t={t}${attrText} />`,
  ];
}

/**
 * user-menu は外枠と内側 1 段の見た目 class を残し SiteUserMenu を差し込む
 *
 * @param element user-menu スロット要素
 * @param slug テーマ slug
 * @param expression SiteUserMenu JSX
 */
function convertUserMenuInnerSlot(
  element: HtmlElement,
  slug: string,
  expression: string,
): string[] {
  const showRegister = userMenuPlaceholderShowsRegister(element);
  const wired = withUserMenuGuestShowRegister(expression, showRegister);
  const inner = firstDirectElementChild(element);
  if (inner === null) {
    return convertInnerExpressionSlot(element, slug, wired);
  }

  const wrapped = wrapElementWithChildren(
    inner.tagName,
    formatAttributeText(inner, slug),
    [wired],
  );

  return wrapPreservedOuterElement(element, slug, wrapped);
}

/**
 * スロット要素の子ツリーを構造保持で変換する
 *
 * @param element スロット要素
 * @param slug テーマ slug
 * @param partId 部品 ID
 * @param convertNode 子ノード変換
 * @param ctx 変換コンテキスト
 */
function convertPreserveSlotElement(
  element: HtmlElement,
  slug: string,
  partId: ThemePartId,
  convertNode: ConvertThemePartNodeFn,
  ctx?: ThemePartConvertContext,
): string[] {
  const childLines = element.childNodes.flatMap((child) =>
    convertNode(child, partId, slug, ctx),
  );

  if (childLines.length === 0 && shouldOmitEmptyHiddenElement(element)) {
    return [];
  }

  return wrapPreservedOuterElement(element, slug, childLines);
}

/**
 * 任意パーツを条件付きで包む
 *
 * @param omitWhenExpression 真のとき描画
 * @param lines 要素 JSX
 */
function wrapOmitWhenExpression(
  omitWhenExpression: string,
  lines: string[],
): string[] {
  const first = lines[0];
  if (lines.length === 1 && first !== undefined && !first.includes('\n')) {
    return [`{${omitWhenExpression} ? ${first} : null}`];
  }

  return [`{${omitWhenExpression} ? (`, ...indentLines(lines, 2), `) : null}`];
}

/**
 * 属性整形（JSX 式で上書きする属性は HTML 側を捨てる）
 *
 * @param element HTML 要素
 * @param slug テーマ slug
 * @param jsxAttributeExpressions 上書き
 */
function formatAttributeTextWithJsxOverrides(
  element: HtmlElement,
  slug: string,
  jsxAttributeExpressions: Readonly<Record<string, string>>,
): string {
  const overrideLower = new Map(
    Object.entries(jsxAttributeExpressions).map(([name, expr]) => [
      name.toLowerCase(),
      { name, expr },
    ]),
  );

  const stripped: HtmlElement = {
    ...element,
    attrs: element.attrs.filter(
      (attr) => !overrideLower.has(attr.name.toLowerCase()),
    ),
  };

  let attrText = formatAttributeText(stripped, slug);
  for (const { name, expr } of overrideLower.values()) {
    attrText += ` ${name}={${expr}}`;
  }

  return attrText;
}

/**
 * HTML 属性にスロット定義の JSX 式属性を重ねる
 *
 * @param element HTML 要素
 * @param slug テーマ slug
 * @param jsxAttributeExpressions 上書き属性
 */
function formatSlotAttributeText(
  element: HtmlElement,
  slug: string,
  jsxAttributeExpressions?: Readonly<Record<string, string>>,
): string {
  if (
    jsxAttributeExpressions === undefined ||
    Object.keys(jsxAttributeExpressions).length === 0
  ) {
    return formatAttributeText(element, slug);
  }

  return formatAttributeTextWithJsxOverrides(
    element,
    slug,
    jsxAttributeExpressions,
  );
}

/**
 * スロット要素の外枠を保ち内側を JSX 式に差し替える
 *
 * @param element スロット要素
 * @param slug テーマ slug
 * @param expression 内側 JSX 式
 * @param options 空非表示・属性上書き
 */
function convertInnerExpressionSlot(
  element: HtmlElement,
  slug: string,
  expression: string,
  options?: {
    omitWhenExpression?: string;
    jsxAttributeExpressions?: Readonly<Record<string, string>>;
  },
): string[] {
  const tag = element.tagName;
  const attrText = formatSlotAttributeText(
    element,
    slug,
    options?.jsxAttributeExpressions,
  );
  const childLines =
    expression === '' || VOID_HTML_ELEMENTS.has(tag) ? [] : [expression];

  let lines: string[];
  if (tag === 'main') {
    lines = [`<main${attrText}>${expression}</main>`];
  } else {
    lines = wrapElementWithChildren(tag, attrText, childLines);
  }

  if (options?.omitWhenExpression) {
    return wrapOmitWhenExpression(options.omitWhenExpression, lines);
  }

  return lines;
}
