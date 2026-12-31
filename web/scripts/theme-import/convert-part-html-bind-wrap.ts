/**
 * bind-src の空 URL 省略、time の dateTime、form label の htmlFor 付与
 */
import {
  isThemeHtmlBindKey,
  themeBindExpression,
  themeBindInnerExpression,
  themeBindSrcExpression,
} from './catalog-binds';
import {
  formatAttributeText,
  indentLines,
  readBindSrcKey,
  VOID_HTML_ELEMENTS,
  type HtmlElement,
  type HtmlTextNode,
} from './convert-part-html-elements';
import { publishedDatePatternFromSample } from './published-date-pattern';

/**
 * bind-src 付き要素を URL があるときだけ描画する JSX に包む
 *
 * @param element HTML 要素
 * @param lines 要素 JSX 行
 */
export function wrapBindSrcElementLines(
  element: HtmlElement,
  lines: string[],
): string[] {
  const key = readBindSrcKey(element);
  if (!key) {
    return lines;
  }

  const expression = themeBindSrcExpression(key);
  const first = lines[0];
  if (lines.length === 1 && first !== undefined && !first.includes('\n')) {
    if (key === 'product.primaryMediaUrl') {
      const emptyClass = productPrimaryMediaEmptyClassName(element);
      return [
        `{${expression} ? ${first} : (<div className=${JSON.stringify(emptyClass)} aria-hidden />)}`,
      ];
    }

    return [`{${expression} ? ${first} : null}`];
  }

  if (key === 'product.primaryMediaUrl') {
    const emptyClass = productPrimaryMediaEmptyClassName(element);
    return [
      `{${expression} ? (`,
      ...indentLines(lines, 2),
      `) : (<div className=${JSON.stringify(emptyClass)} aria-hidden />)}`,
    ];
  }

  return [`{${expression} ? (`, ...indentLines(lines, 2), `) : null}`];
}

/**
 * 主画像未設定時の空枠 class（img のサイズ系を流用）
 *
 * @param element bind-src 付き img
 */
function productPrimaryMediaEmptyClassName(element: HtmlElement): string {
  const classAttr = element.attrs.find((attr) => attr.name === 'class');
  const fromImg = (classAttr?.value ?? '')
    .split(/\s+/)
    .filter((token) => token !== '' && !token.startsWith('object-'));
  const base =
    fromImg.length > 0
      ? fromImg.join(' ')
      : 'h-16 w-16 shrink-0 border border-dashed border-border bg-muted/30';

  if (base.includes('border-dashed')) {
    return base;
  }

  return `${base} border border-dashed border-border bg-muted/30`;
}

/**
 * bind 要素の追加属性（time の dateTime、form label の htmlFor）
 *
 * @param element HTML 要素
 * @param slug テーマ slug
 * @param bindKey bind キー
 */
export function formatBoundElementAttributeText(
  element: HtmlElement,
  slug: string,
  bindKey: string,
): string {
  const attrText = formatAttributeText(element, slug);
  if (
    element.tagName === 'time' &&
    bindKey === 'article.publishedAt' &&
    !attrText.includes('dateTime=')
  ) {
    return `${attrText} dateTime={article.publishedAt ?? undefined}`;
  }

  if (
    element.tagName !== 'label' ||
    bindKey !== 'form.part.label' ||
    attrText.includes('htmlFor=')
  ) {
    return attrText;
  }

  return `${attrText} htmlFor={\`field-\${part.fieldKey}\`}`;
}

/**
 * article.publishedAt を formatPublishedDate 呼び出しにする
 *
 * サンプルが日付なら主言語上書き（他 locale は同梱翻訳）。読めなければ上書きなし。
 *
 * @param element bind 要素
 */
export function publishedAtBindExpression(element: HtmlElement): string {
  const pattern = publishedDatePatternFromSample(readDescendantText(element));
  const resolveOptions =
    '{ fallbackLocale: publicI18n.fallbackLocale, primaryLocale: publicI18n.primaryLocale }';

  if (pattern === null) {
    return `{formatPublishedDate(article.publishedAt, undefined, publicI18n.locale, ${resolveOptions})}`;
  }

  return `{formatPublishedDate(article.publishedAt, publishedDatePatternsWithDefaults(${JSON.stringify(pattern)}, publicI18n.primaryLocale), publicI18n.locale, ${resolveOptions})}`;
}

/**
 * 子孫テキストを連結する
 *
 * @param element 要素
 */
function readDescendantText(element: HtmlElement): string {
  const chunks: string[] = [];
  collectTextNodes(element, chunks);

  return chunks.join('').trim();
}

/**
 * テキストノードを集める
 *
 * @param node ノード
 * @param chunks 出力
 */
function collectTextNodes(
  node: HtmlElement | HtmlTextNode,
  chunks: string[],
): void {
  if (node.nodeName === '#text') {
    chunks.push((node as HtmlTextNode).value);
    return;
  }

  if (!('childNodes' in node)) {
    return;
  }

  for (const child of node.childNodes) {
    if (child.nodeName === '#comment') {
      continue;
    }

    collectTextNodes(child as HtmlElement, chunks);
  }
}

/**
 * data-shocotte-bind 付き要素を JSX へ変換する
 *
 * @param element HTML 要素
 * @param slug テーマ slug
 * @param bindKey bind キー
 */
export function convertBoundElement(
  element: HtmlElement,
  slug: string,
  bindKey: string,
): string[] {
  const tag = element.tagName;
  const attrText = formatBoundElementAttributeText(element, slug, bindKey);

  if (isThemeHtmlBindKey(bindKey)) {
    const innerExpression = themeBindInnerExpression(bindKey);
    return wrapBindSrcElementLines(element, [
      `<${tag}${attrText} dangerouslySetInnerHTML={{ __html: ${innerExpression} }} />`,
    ]);
  }

  const expression =
    bindKey === 'article.publishedAt'
      ? publishedAtBindExpression(element)
      : themeBindExpression(bindKey);

  if (VOID_HTML_ELEMENTS.has(tag)) {
    return wrapBindSrcElementLines(element, [`<${tag}${attrText} />`]);
  }

  return wrapBindSrcElementLines(element, [
    `<${tag}${attrText}>${expression}</${tag}>`,
  ]);
}
