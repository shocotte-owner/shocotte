/**
 * 部品 HTML → JSX 変換の list-map ヘルパ
 */
import type { ThemePartSlotDefinition } from './catalog';
import {
  formatAttributeText,
  indentLines,
  wrapElementWithChildren,
  type HtmlElement,
} from './convert-part-html-elements';
import { rewriteNavTemplateCurrentAnchors } from './convert-part-html-nav-current';

/**
 * リスト map 用に子 li / article /（nav スロットのみ）a を列挙する
 *
 * @param element コンテナ要素
 * @param slotId スロット ID
 */
export function listDirectItemElements(
  element: HtmlElement,
  slotId?: string,
): HtmlElement[] {
  const items: HtmlElement[] = [];

  for (const child of element.childNodes) {
    if (child.nodeName === '#text') {
      continue;
    }

    const childElement = child as HtmlElement;
    if (childElement.tagName === 'li' || childElement.tagName === 'article') {
      items.push(childElement);
      continue;
    }

    if (slotId === 'nav' && childElement.tagName === 'a') {
      items.push(childElement);
    }
  }

  return items;
}

/**
 * JSX 行を articles.data.map で包む
 *
 * @param itemLines テンプレ 1 件の JSX 行
 */
export function wrapLinesInArticlesMap(itemLines: string[]): string[] {
  const keyedLines = ensureArticleListItemKey(itemLines);

  if (keyedLines.length === 0) {
    return ['{articles.data.map((article) => null)}'];
  }

  if (keyedLines.length === 1 && !keyedLines[0]?.includes('\n')) {
    return [`{articles.data.map((article) => (${keyedLines[0]}))}`];
  }

  return [
    '{articles.data.map((article) => (',
    ...indentLines(keyedLines, 2),
    '))}',
  ];
}

/**
 * JSX 行を products.data.map で包む
 *
 * @param itemLines テンプレ 1 件の JSX 行
 */
export function wrapLinesInProductsMap(itemLines: string[]): string[] {
  const keyedLines = ensureProductListItemKey(itemLines);

  if (keyedLines.length === 0) {
    return ['{products.data.map((product) => null)}'];
  }

  if (keyedLines.length === 1 && !keyedLines[0]?.includes('\n')) {
    return [`{products.data.map((product) => (${keyedLines[0]}))}`];
  }

  return [
    '{products.data.map((product) => (',
    ...indentLines(keyedLines, 2),
    '))}',
  ];
}

/**
 * list-map テンプレのルート li / article に article key を付与する
 *
 * @param itemLines テンプレ 1 件の JSX 行
 */
export function ensureArticleListItemKey(itemLines: string[]): string[] {
  if (itemLines.length === 0) {
    return itemLines;
  }

  const first = itemLines[0] ?? '';
  if (
    (first.startsWith('<li ') || first.startsWith('<article ')) &&
    !first.includes('key={article.id}')
  ) {
    const tagged = first.startsWith('<li ')
      ? first.replace('<li ', '<li key={article.id} ')
      : first.replace('<article ', '<article key={article.id} ');

    return [tagged, ...itemLines.slice(1)];
  }

  return itemLines;
}

/**
 * products list-map テンプレのルート li に product key を付与する
 *
 * @param itemLines テンプレ 1 件の JSX 行
 */
export function ensureProductListItemKey(itemLines: string[]): string[] {
  if (itemLines.length === 0) {
    return itemLines;
  }

  const first = itemLines[0] ?? '';
  if (first.startsWith('<li ') && !first.includes('key={product.id}')) {
    return [
      first.replace('<li ', '<li key={product.id} '),
      ...itemLines.slice(1),
    ];
  }

  return itemLines;
}

/**
 * nav list-map テンプレのルート a / SiteNavCurrentAnchor / li に navItem key を付与する
 *
 * @param itemLines テンプレ 1 件の JSX 行
 */
export function ensureNavItemKey(itemLines: string[]): string[] {
  if (itemLines.length === 0) {
    return itemLines;
  }

  const first = itemLines[0] ?? '';
  if (
    first.startsWith('<SiteNavCurrentAnchor ') &&
    !first.includes('key={navItem.href}')
  ) {
    return [
      first.replace(
        '<SiteNavCurrentAnchor ',
        '<SiteNavCurrentAnchor key={navItem.href} ',
      ),
      ...itemLines.slice(1),
    ];
  }

  if (first.startsWith('<a ') && !first.includes('key={navItem.href}')) {
    return [
      first.replace('<a ', '<a key={navItem.href} '),
      ...itemLines.slice(1),
    ];
  }

  if (first.startsWith('<li ') && !first.includes('key={navItem.href}')) {
    return [
      first.replace('<li ', '<li key={navItem.href} '),
      ...itemLines.slice(1),
    ];
  }

  return itemLines;
}

/**
 * nav テンプレから className 文字列を取り出す
 *
 * @param itemLines テンプレ 1 件の JSX 行
 */
export function extractNavLinkClassName(itemLines: string[]): string {
  const joined = itemLines.join('\n');
  const doubleQuoted = joined.match(/className="([^"]*)"/);
  if (doubleQuoted?.[1] !== undefined) {
    return doubleQuoted[1];
  }

  const singleQuoted = joined.match(/className='([^']*)'/);
  if (singleQuoted?.[1] !== undefined) {
    return singleQuoted[1];
  }

  return '';
}

/**
 * JSX 属性文字列から className 値を取り出す
 *
 * @param attrText formatAttributeText の結果
 */
export function extractClassNameFromAttrText(attrText: string): string {
  const doubleQuoted = attrText.match(/\sclassName="([^"]*)"/);
  if (doubleQuoted?.[1] !== undefined) {
    return doubleQuoted[1];
  }

  const singleQuoted = attrText.match(/\sclassName='([^']*)'/);
  if (singleQuoted?.[1] !== undefined) {
    return singleQuoted[1];
  }

  return '';
}

/**
 * nav スロットを ImportedSiteNav（SP 代替導線付き）へ変換する
 *
 * @param navAttrText nav 要素の属性文字列
 * @param itemLines   テンプレ 1 件の JSX 行（link class 抽出に使う）
 */
export function wrapNavSlotAsImportedSiteNav(
  navAttrText: string,
  itemLines: string[],
): string[] {
  const keyedLines = ensureNavItemKey(
    rewriteNavTemplateCurrentAnchors(itemLines),
  );
  const navClassName = extractClassNameFromAttrText(navAttrText)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"');
  const linkClassName = extractNavLinkClassName(keyedLines)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"');

  return [
    `{<ImportedSiteNav className="${navClassName}" items={navItems} linkClassName="${linkClassName}" />}`,
  ];
}

/**
 * リストスロットを 1 行テンプレ + map で変換する
 *
 * @param element     リストコンテナ要素
 * @param slug        テーマ slug
 * @param slot        スロット定義
 * @param convertItem テンプレ要素 → JSX 行
 */
export function convertListMapSlot(
  element: HtmlElement,
  slug: string,
  slot: ThemePartSlotDefinition,
  convertItem: (item: HtmlElement) => string[],
): string[] {
  const tag = element.tagName;
  const attrText = formatAttributeText(element, slug);
  const itemElements = listDirectItemElements(element, slot.id);

  if (itemElements.length === 0) {
    const fallback = slot.jsxExpression.trim();
    if (fallback.length === 0) {
      return [`<${tag}${attrText}></${tag}>`];
    }

    return fallback.split('\n');
  }

  const templateLines = convertItem(itemElements[0]);

  if (slot.id === 'nav') {
    return wrapNavSlotAsImportedSiteNav(attrText, templateLines);
  }

  if (slot.id === 'products') {
    return wrapElementWithChildren(
      tag,
      attrText,
      wrapLinesInProductsMap(templateLines),
    );
  }

  return wrapElementWithChildren(
    tag,
    attrText,
    wrapLinesInArticlesMap(templateLines),
  );
}

/**
 * footer リンク 1 件テンプレのルート li に key を付与する
 *
 * @param itemLines テンプレ 1 件の JSX 行
 */
export function ensureFooterLinkItemKey(itemLines: string[]): string[] {
  if (itemLines.length === 0) {
    return itemLines;
  }

  const first = itemLines[0] ?? '';
  if (
    /^<li[\s>]/.test(first) &&
    !first.includes('key={`${footerColumn.title}')
  ) {
    return [
      first.replace(
        /^<li/,
        '<li key={`${footerColumn.title}-${footerLink.href}-${footerLink.label}`}',
      ),
      ...itemLines.slice(1),
    ];
  }

  return itemLines;
}

/**
 * footer 列テンプレのルート要素に key を付与する
 *
 * @param columnLines 列テンプレ JSX 行
 */
export function ensureFooterLinkColumnKey(columnLines: string[]): string[] {
  if (columnLines.length === 0) {
    return columnLines;
  }

  const first = columnLines[0] ?? '';
  if (/^<div[\s>]/.test(first) && !first.includes('key={footerColumn.title}')) {
    return [
      first.replace(/^<div/, '<div key={footerColumn.title}'),
      ...columnLines.slice(1),
    ];
  }

  return columnLines;
}

/**
 * JSX 行を footerColumn.links の map で包む
 *
 * @param itemLines リンク 1 件の JSX 行
 */
export function wrapLinesInFooterLinksMap(itemLines: string[]): string[] {
  const keyedLines = ensureFooterLinkItemKey(itemLines);

  if (keyedLines.length === 0) {
    return ['{footerColumn.links.map((footerLink) => null)}'];
  }

  if (keyedLines.length === 1 && !keyedLines[0]?.includes('\n')) {
    return [`{footerColumn.links.map((footerLink) => (${keyedLines[0]}))}`];
  }

  return [
    '{footerColumn.links.map((footerLink) => (',
    ...indentLines(keyedLines, 2),
    '))}',
  ];
}

/**
 * JSX 行を footerLinkColumns の map で包む
 *
 * @param columnLines 列テンプレ JSX 行
 */
export function wrapLinesInFooterLinkColumnsMap(
  columnLines: string[],
): string[] {
  const keyedLines = ensureFooterLinkColumnKey(columnLines);

  if (keyedLines.length === 0) {
    return ['{footerLinkColumns.map((footerColumn) => null)}'];
  }

  if (keyedLines.length === 1 && !keyedLines[0]?.includes('\n')) {
    return [`{footerLinkColumns.map((footerColumn) => (${keyedLines[0]}))}`];
  }

  return [
    '{footerLinkColumns.map((footerColumn) => (',
    ...indentLines(keyedLines, 2),
    '))}',
  ];
}

/**
 * form-part-row テンプレのルート要素に part key を付与する
 *
 * @param rowLines 行テンプレ JSX 行
 */
export function ensureFormPartRowKey(rowLines: string[]): string[] {
  if (rowLines.length === 0) {
    return rowLines;
  }

  const first = rowLines[0] ?? '';
  if (!first.includes('key={part.fieldKey}')) {
    const tagged = first.replace(
      /^<\w+/,
      (tag) => `${tag} key={part.fieldKey}`,
    );
    return [tagged, ...rowLines.slice(1)];
  }

  return rowLines;
}

/**
 * JSX 行を form.parts の map で包む
 *
 * @param rowLines フィールド 1 行テンプレの JSX 行
 */
export function wrapLinesInFormPartsMap(rowLines: string[]): string[] {
  const keyedLines = ensureFormPartRowKey(rowLines);

  if (keyedLines.length === 0) {
    return ['{form.parts.map((part) => null)}'];
  }

  if (keyedLines.length === 1 && !keyedLines[0]?.includes('\n')) {
    return [`{form.parts.map((part) => (${keyedLines[0]}))}`];
  }

  return ['{form.parts.map((part) => (', ...indentLines(keyedLines, 2), '))}'];
}
