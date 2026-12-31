/**
 * 部品 HTML → JSX 変換の form-view（list-map + usePublicForm 配線）ヘルパ
 */
import { getThemePartById, type ThemePartId } from './catalog';
import type { ThemePartSlotDefinition } from './catalog-part-slots';
import {
  formatAttributeText,
  readClassName,
  readSlotId,
  wrapElementWithChildren,
  type HtmlElement,
} from './convert-part-html-elements';
import { wrapLinesInFormPartsMap } from './convert-part-html-list-map';

/**
 * 要素の要素子だけを返す（テキストは無視）
 *
 * @param element 親要素
 */
export function listElementChildren(element: HtmlElement): HtmlElement[] {
  const items: HtmlElement[] = [];

  for (const child of element.childNodes) {
    if (child.nodeName === '#text') {
      continue;
    }

    items.push(child as HtmlElement);
  }

  return items;
}

/**
 * 入力プレースホルダ枠（中身が form-part-field だけの要素）か
 *
 * @param element HTML 要素
 */
export function isFormPartFieldPlaceholderWrapper(
  element: HtmlElement,
): boolean {
  const children = listElementChildren(element);
  if (children.length !== 1) {
    return false;
  }

  const only = children[0];
  return only !== undefined && readSlotId(only) === 'form-part-field';
}

/**
 * form-part-field JSX に単行入力枠 class を付与する
 *
 * @param expression PublicFormPartField JSX
 * @param chromeClassName プレースホルダ枠の class
 */
export function withFormPartFieldChromeClassName(
  expression: string,
  chromeClassName: string,
): string {
  if (chromeClassName === '' || expression.includes(' chromeClassName=')) {
    return expression;
  }

  const attr = ` chromeClassName=${JSON.stringify(chromeClassName)}`;
  if (expression.endsWith(' />')) {
    return `${expression.slice(0, -3)}${attr} />`;
  }

  if (expression.endsWith('/>')) {
    return `${expression.slice(0, -2)}${attr} />`;
  }

  return `${expression}${attr}`;
}

/**
 * form-part-field スロットを枠 class 付き JSX にする（外枠は出さない）
 *
 * @param element スロット要素
 * @param expression カタログの PublicFormPartField JSX
 */
export function convertFormPartFieldSlot(
  element: HtmlElement,
  expression: string,
): string[] {
  return formPartFieldJsx(expression, readClassName(element));
}

/**
 * 入力プレースホルダ枠を PublicFormPartField に畳む
 *
 * @param element 枠要素
 * @param partId 部品 ID
 */
export function convertFormPartFieldPlaceholderWrapper(
  element: HtmlElement,
  partId: ThemePartId,
): string[] {
  const children = listElementChildren(element);
  const slotElement = children[0];
  if (slotElement === undefined) {
    return [];
  }

  const expression =
    getThemePartById(partId)
      .slots.find((slot) => slot.id === 'form-part-field')
      ?.jsxExpression.trim() ?? '';
  const chrome = readClassName(slotElement) || readClassName(element);

  return formPartFieldJsx(expression, chrome);
}

/** 列幅（グリッド）の class か */
const FORM_FIELD_FRAME_CLASS =
  /^(?:(?:sm|md|lg|xl|2xl):)?(?:col-span-|col-start-|col-end-|row-span-|row-start-|row-end-|min-w-|w-)/;

/**
 * 列の class は枠、h-10 等は単行 chrome に分ける
 *
 * @param className 枠またはスロットの class
 */
export function splitFormFieldClass(className: string): {
  frame: string;
  chrome: string;
} {
  const frame: string[] = [];
  const chrome: string[] = [];
  for (const token of className.split(/\s+/).filter((item) => item !== '')) {
    if (FORM_FIELD_FRAME_CLASS.test(token)) {
      frame.push(token);
      continue;
    }

    chrome.push(token);
  }

  return { frame: frame.join(' '), chrome: chrome.join(' ') };
}

/**
 * 列の枠があるときだけ div で PublicFormPartField を包む
 *
 * @param expression PublicFormPartField JSX
 * @param className 枠またはスロットの class
 */
function formPartFieldJsx(expression: string, className: string): string[] {
  const { frame, chrome } = splitFormFieldClass(className);
  const field = withFormPartFieldChromeClassName(expression, chrome);
  if (frame === '') {
    return [field];
  }

  return [`<div className=${JSON.stringify(frame)}>${field}</div>`];
}

/**
 * form-view 直下の form-part-row テンプレ要素を列挙する
 *
 * @param element form コンテナ要素
 */
export function listFormPartRowElements(element: HtmlElement): HtmlElement[] {
  const items: HtmlElement[] = [];

  for (const child of element.childNodes) {
    if (child.nodeName === '#text') {
      continue;
    }

    const childElement = child as HtmlElement;
    if (readSlotId(childElement) === 'form-part-row') {
      items.push(childElement);
    }
  }

  return items;
}

/**
 * submit ボタン行に disabled={busy} を付与する
 *
 * @param lines ボタン JSX 行
 */
export function ensureSubmitButtonBusyState(lines: string[]): string[] {
  if (lines.length === 0) {
    return lines;
  }

  const first = lines[0] ?? '';
  if (!first.includes('<button') || first.includes('disabled={busy}')) {
    return lines;
  }

  const tagged = first.replace('<button', '<button disabled={busy}');
  return [tagged, ...lines.slice(1)];
}

/**
 * form-view 直下の form-part-row 以外の子要素 JSX を組み立てる
 *
 * @param element form コンテナ要素
 * @param partId 部品 ID
 * @param slug テーマ slug
 * @param convertChild 子要素変換関数
 */
function listFormViewStaticChildLines(
  element: HtmlElement,
  partId: ThemePartId,
  slug: string,
  convertChild: (
    child: HtmlElement,
    partId: ThemePartId,
    slug: string,
  ) => string[],
): string[] {
  const staticChildLines: string[] = [];

  for (const child of element.childNodes) {
    if (child.nodeName === '#text') {
      continue;
    }

    const childElement = child as HtmlElement;
    if (readSlotId(childElement) === 'form-part-row') {
      continue;
    }

    const lines = convertChild(childElement, partId, slug);
    if (childElement.tagName === 'button') {
      staticChildLines.push(...ensureSubmitButtonBusyState(lines));
      continue;
    }

    staticChildLines.push(...lines);
  }

  return staticChildLines;
}

/**
 * form-view スロットを form.parts map 付き form へ変換する
 *
 * @param element form 要素
 * @param slug テーマ slug
 * @param partId 部品 ID
 * @param slot スロット定義
 * @param formViewComponentRef シェル用 FormView 参照名
 * @param formViewJsxExpression PublicFormView フォールバック式
 * @param convertChild 子要素変換関数
 */
export function convertFormViewSlot(
  element: HtmlElement,
  slug: string,
  partId: ThemePartId,
  slot: ThemePartSlotDefinition,
  formViewComponentRef: string | undefined,
  formViewJsxExpression: string | undefined,
  convertChild: (
    child: HtmlElement,
    partId: ThemePartId,
    slug: string,
  ) => string[],
): string[] {
  const rowElements = listFormPartRowElements(element);

  if (rowElements.length === 0) {
    if (formViewComponentRef) {
      return [`<${formViewComponentRef} form={form} />`];
    }

    const expression =
      formViewJsxExpression?.trim() || slot.jsxExpression.trim();
    return [expression];
  }

  const rowTemplate = rowElements[0];
  if (rowTemplate === undefined) {
    return [`<${formViewComponentRef ?? 'PublicFormView'} form={form} />`];
  }

  const staticChildLines = listFormViewStaticChildLines(
    element,
    partId,
    slug,
    convertChild,
  );
  const rowLines = convertChild(rowTemplate, partId, slug);
  const mapLines = wrapLinesInFormPartsMap(rowLines);
  const attrText = formatAttributeText(element, slug);
  const formAttrText = `${attrText} onSubmit={submit} noValidate`;

  return wrapElementWithChildren('form', formAttrText, [
    '<AuthFormAlerts banner={formAlertBanner(banner, fieldErrors)} />',
    ...mapLines,
    ...staticChildLines,
  ]);
}
