/**
 * 部品 HTML → JSX 変換の共有ヘルパ
 */
import { parseFragment, type DefaultTreeAdapterTypes } from 'parse5';
import { themeBindHrefExpression } from './catalog-binds';
import { THEME_I18N_KEY_ATTR } from './catalog-i18n-key';
import {
  formatLocalizedStaticHrefAttribute,
  shouldLocalizeStaticHref,
} from './convert-part-html-href';
import {
  applyProductPrimaryMediaBindAttrs,
  formatBindSrcAttribute,
} from './convert-part-html-object-contain';

/** parse5 要素ノード */
export type HtmlElement = DefaultTreeAdapterTypes.Element;
/** parse5 テキストノード */
export type HtmlTextNode = DefaultTreeAdapterTypes.TextNode;

export const VOID_HTML_ELEMENTS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

const HTML_TO_JSX_ATTR: Record<string, string> = {
  class: 'className',
  for: 'htmlFor',
};

/**
 * HTML 属性名を React JSX 用に変換する
 *
 * @param name 属性名
 */
export function htmlAttributeNameToJsx(name: string): string {
  const mapped = HTML_TO_JSX_ATTR[name];
  if (mapped) {
    return mapped;
  }

  if (name.startsWith('data-') || name.startsWith('aria-')) {
    return name;
  }

  if (!name.includes('-')) {
    return name;
  }

  return name.replace(/-([a-z])/g, (_match, letter: string) =>
    letter.toUpperCase(),
  );
}

const SHOCOTTE_ATTRS_TO_STRIP = new Set([
  'data-shocotte-slot',
  'data-shocotte-bind',
  'data-shocotte-bind-href',
  'data-shocotte-bind-src',
  'data-shocotte-token',
  'data-shocotte-value',
  'data-shocotte-top-mode',
  'data-shocotte-top-section',
  'data-shocotte-i18n-key',
]);

/**
 * 要素の class 属性値を返す
 *
 * @param element HTML 要素
 */
export function readClassName(element: HtmlElement): string {
  return element.attrs.find((attr) => attr.name === 'class')?.value ?? '';
}

/**
 * 変換結果が空の要素を JSX から落とすか（Shocotte メタ用 hidden のみ）
 *
 * Tailwind の `hidden lg:block` や `overflow-hidden` は対象外。bind 付き要素も保持する
 *
 * @param element HTML 要素
 */
export function shouldOmitEmptyHiddenElement(element: HtmlElement): boolean {
  const classTokens = readClassName(element).split(/\s+/).filter(Boolean);
  if (!classTokens.includes('hidden')) {
    return false;
  }

  if (classTokens.some((token) => /^(sm|md|lg|xl|2xl):/.test(token))) {
    return false;
  }

  return !(
    readBindKey(element) ||
    readBindHrefKey(element) ||
    readBindSrcKey(element)
  );
}

/**
 * 要素属性を JSX 文字列へ整形する
 *
 * @param element HTML 要素
 * @param slug テーマ slug
 */
export function formatAttributeText(
  element: HtmlElement,
  slug: string,
): string {
  const attrs = formatAttributes(element, slug);
  return attrs.length > 0 ? ` ${attrs.join(' ')}` : '';
}

/**
 * 要素の data-shocotte-bind-href 属性値を返す
 *
 * @param element HTML 要素
 */
export function readBindHrefKey(element: HtmlElement): string | undefined {
  return element.attrs.find((attr) => attr.name === 'data-shocotte-bind-href')
    ?.value;
}

/**
 * 要素の data-shocotte-bind-src 属性値を返す
 *
 * @param element HTML 要素
 */
export function readBindSrcKey(element: HtmlElement): string | undefined {
  return element.attrs.find((attr) => attr.name === 'data-shocotte-bind-src')
    ?.value;
}

/**
 * 要素属性を JSX 文字列配列へ整形する
 *
 * @param element HTML 要素
 * @param slug テーマ slug
 */
export function formatAttributes(element: HtmlElement, slug: string): string[] {
  const bindHrefKey = readBindHrefKey(element);
  const bindSrcKey = readBindSrcKey(element);
  const attrs = element.attrs
    .filter(
      (attr) =>
        !SHOCOTTE_ATTRS_TO_STRIP.has(attr.name) &&
        !(bindHrefKey && attr.name === 'href') &&
        !(bindSrcKey && attr.name === 'src'),
    )
    .map((attr) =>
      shouldLocalizeStaticHref(element.tagName, attr.name, attr.value)
        ? formatLocalizedStaticHrefAttribute(attr.value)
        : formatAttribute(attr.name, attr.value, slug),
    );

  if (bindHrefKey) {
    attrs.push(`href={${themeBindHrefExpression(bindHrefKey)}}`);
  }

  if (bindSrcKey) {
    attrs.push(formatBindSrcAttribute(bindSrcKey));
    if (bindSrcKey === 'product.primaryMediaUrl') {
      return applyProductPrimaryMediaBindAttrs(attrs);
    }
  }

  return attrs;
}

/**
 * 単一属性を JSX 形式へ整形する
 *
 * @param name 属性名
 * @param value 属性値
 * @param slug テーマ slug
 */
export function formatAttribute(
  name: string,
  value: string,
  slug: string,
): string {
  const jsxName = htmlAttributeNameToJsx(name);
  const normalized = value.replaceAll('theme-{{slug}}', `theme-${slug}`);

  if (jsxName === 'className') {
    return `className=${JSON.stringify(normalized)}`;
  }

  return `${jsxName}=${JSON.stringify(normalized)}`;
}

/**
 * JSX テキストをエスケープする
 *
 * @param text 生テキスト
 */
export function escapeJsxText(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}

/**
 * 行配列をインデントする
 *
 * @param lines JSX 行
 * @param spaces スペース数
 */
export function indentLines(lines: string[], spaces: number): string[] {
  const prefix = ' '.repeat(spaces);
  return lines.map((line) => `${prefix}${line}`);
}

/**
 * 子ノードを包む要素 JSX を組み立てる
 *
 * @param tag 要素名
 * @param attrText 属性文字列
 * @param childLines 子 JSX 行
 */
export function wrapElementWithChildren(
  tag: string,
  attrText: string,
  childLines: string[],
): string[] {
  if (VOID_HTML_ELEMENTS.has(tag)) {
    return [`<${tag}${attrText} />`];
  }

  if (childLines.length === 0) {
    return [`<${tag}${attrText}></${tag}>`];
  }

  if (childLines.length === 1 && !childLines[0]?.includes('\n')) {
    return [`<${tag}${attrText}>${childLines[0]}</${tag}>`];
  }

  return [`<${tag}${attrText}>`, ...indentLines(childLines, 2), `</${tag}>`];
}

/**
 * 静的 href 属性値を返す（bind-href 付き要素は除外）
 *
 * @param element HTML 要素
 */
export function readStaticHref(element: HtmlElement): string | undefined {
  if (readBindHrefKey(element)) {
    return undefined;
  }

  return element.attrs.find((attr) => attr.name === 'href')?.value;
}

/**
 * href を除いた属性文字列を返す（Next Link 用）
 *
 * @param element HTML 要素
 * @param slug テーマ slug
 */
export function formatAttributeTextWithoutHref(
  element: HtmlElement,
  slug: string,
): string {
  const attrs = formatAttributes(element, slug).filter(
    (attr) => !attr.startsWith('href='),
  );
  return attrs.length > 0 ? ` ${attrs.join(' ')}` : '';
}

/**
 * 直下の最初の要素子を返す（テキストは飛ばす）
 *
 * @param element 親要素
 */
export function firstDirectElementChild(
  element: HtmlElement,
): HtmlElement | null {
  for (const child of element.childNodes) {
    if (child.nodeName === '#text') {
      continue;
    }

    if ('tagName' in child) {
      return child as HtmlElement;
    }
  }

  return null;
}

/**
 * preserve 展開の外枠要素を JSX へ包む（トップ href="/" は Link）
 *
 * @param element HTML 要素
 * @param slug テーマ slug
 * @param childLines 子 JSX 行
 */
export function wrapPreservedOuterElement(
  element: HtmlElement,
  slug: string,
  childLines: string[],
): string[] {
  const tag = element.tagName;

  if (tag === 'a' && readStaticHref(element) === '/') {
    return wrapElementWithChildren(
      'Link',
      ` href={publicHref("/", publicI18n)}${formatAttributeTextWithoutHref(element, slug)}`,
      childLines,
    );
  }

  const attrText = formatAttributeText(element, slug);
  return wrapElementWithChildren(tag, attrText, childLines);
}

/**
 * 要素の data-shocotte-bind 属性値を返す
 *
 * @param element HTML 要素
 */
export function readBindKey(element: HtmlElement): string | undefined {
  return element.attrs.find((attr) => attr.name === 'data-shocotte-bind')
    ?.value;
}

/**
 * 要素の data-shocotte-slot 属性値を返す
 *
 * @param element HTML 要素
 */
export function readSlotId(element: HtmlElement): string | undefined {
  return element.attrs.find((attr) => attr.name === 'data-shocotte-slot')
    ?.value;
}

/**
 * 要素の data-shocotte-i18n-key 属性値を返す
 *
 * @param element HTML 要素
 */
export function readI18nKey(element: HtmlElement): string | undefined {
  return element.attrs.find((attr) => attr.name === THEME_I18N_KEY_ATTR)?.value;
}

/**
 * 要素の data-shocotte-token 属性値を返す
 *
 * @param element HTML 要素
 */
export function readTokenId(element: HtmlElement): string | undefined {
  return element.attrs.find((attr) => attr.name === 'data-shocotte-token')
    ?.value;
}

/**
 * トークン専用メタ要素か（slot 無しで token のみ）
 *
 * @param element HTML 要素
 */
export function isTokenOnlyElement(element: HtmlElement): boolean {
  return Boolean(readTokenId(element)) && !readSlotId(element);
}

/** parse5 ノード */
type HtmlNode = DefaultTreeAdapterTypes.Node;
/** parse5 要素 */
type HtmlElementNode = DefaultTreeAdapterTypes.Element;
/** parse5 子ノードを持つノード */
type HtmlParentNode = DefaultTreeAdapterTypes.ParentNode;

/**
 * page.form に form-view 外の見出し（h1）があるか
 *
 * @param html 部品 HTML
 */
export function pageFormHtmlHasExternalHeading(html: string): boolean {
  const fragment = parseFragment(html);
  const formView = findElementBySlotId(fragment, 'form-view');
  const headings = collectElementsByTagName(fragment, 'h1');

  return headings.some(
    (heading) => formView === null || !elementContains(formView, heading),
  );
}

/**
 * data-shocotte-slot を持つ要素を深さ優先で探す
 *
 * @param root 探索ルート
 * @param slotId スロット ID
 */
function findElementBySlotId(
  root: HtmlNode,
  slotId: string,
): HtmlElementNode | null {
  if (!isHtmlParentNode(root)) {
    return null;
  }

  if (isHtmlElement(root) && readSlotId(root) === slotId) {
    return root;
  }

  for (const child of root.childNodes) {
    const found = findElementBySlotId(child, slotId);
    if (found) {
      return found;
    }
  }

  return null;
}

/**
 * 要素配下に別要素が含まれるか
 *
 * @param ancestor 祖先要素
 * @param descendant 子孫候補
 */
function elementContains(
  ancestor: HtmlElementNode,
  descendant: HtmlElementNode,
): boolean {
  for (const child of ancestor.childNodes) {
    if (!isHtmlElement(child)) {
      continue;
    }

    if (child === descendant || elementContains(child, descendant)) {
      return true;
    }
  }

  return false;
}

/**
 * 指定タグの要素を列挙する
 *
 * @param root 探索ルート
 * @param tagName タグ名
 */
function collectElementsByTagName(
  root: HtmlNode,
  tagName: string,
): HtmlElementNode[] {
  const items: HtmlElementNode[] = [];

  /** 子ノードを再帰走査する */
  const walk = (node: HtmlNode): void => {
    if (!isHtmlElement(node)) {
      return;
    }

    if (node.tagName === tagName) {
      items.push(node);
    }

    for (const child of node.childNodes) {
      walk(child);
    }
  };

  if (isHtmlElement(root)) {
    walk(root);
    return items;
  }

  if (isHtmlParentNode(root)) {
    for (const child of root.childNodes) {
      walk(child);
    }
  }

  return items;
}

/**
 * parse5 要素ノードか
 *
 * @param node ノード
 */
function isHtmlElement(node: HtmlNode): node is HtmlElementNode {
  return 'tagName' in node;
}

/**
 * parse5 子ノードを持つノードか
 *
 * @param node ノード
 */
function isHtmlParentNode(node: HtmlNode): node is HtmlParentNode {
  return 'childNodes' in node;
}

/**
 * form-view スロット用 PublicFormView JSX
 *
 * @param html page.form HTML
 */
export function buildFormViewJsxExpression(html: string): string {
  return pageFormHtmlHasExternalHeading(html)
    ? '<PublicFormView form={form} showTitle={false} />'
    : '<PublicFormView form={form} />';
}
