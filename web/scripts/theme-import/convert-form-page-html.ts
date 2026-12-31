/**
 * page.form 部品 HTML をシェル JSX と FormView JSX へ変換する。
 */
import {
  parseFragment,
  serializeOuter,
  type DefaultTreeAdapterTypes,
} from 'parse5';
import { formViewExportNameFromSlug } from './catalog';
import { convertThemePartHtml } from './convert-part-html';
import {
  buildFormViewJsxExpression,
  readSlotId,
  type HtmlElement,
} from './convert-part-html-elements';
import { listFormPartRowElements } from './convert-part-html-form-view';

/** parse5 要素ノード */
type Element = DefaultTreeAdapterTypes.Element;

/** page.form 変換結果 */
export interface FormPageConvertedJsx {
  shellJsx: string;
  formViewJsx: string | null;
}

/**
 * HTML 要素かどうか
 *
 * @param node parse5 ノード
 */
function isHtmlElement(
  node: DefaultTreeAdapterTypes.Node,
): node is DefaultTreeAdapterTypes.Element {
  return node.nodeName !== '#text' && node.nodeName !== '#comment';
}

/**
 * HTML ツリーから form-view スロット要素を探す
 *
 * @param root 探索ルート
 */
function findFormViewElement(root: Element): Element | null {
  if (isHtmlElement(root) && readSlotId(root as HtmlElement) === 'form-view') {
    return root;
  }

  for (const child of root.childNodes) {
    if (!isHtmlElement(child)) {
      continue;
    }

    const found = findFormViewElement(child);
    if (found) {
      return found;
    }
  }

  return null;
}

/**
 * 部品 HTML から form-view 要素を取得する
 *
 * @param html 部品 HTML
 */
function findFormViewElementInHtml(html: string): Element | null {
  const fragment = parseFragment(html);

  for (const child of fragment.childNodes) {
    if (!isHtmlElement(child)) {
      continue;
    }

    const found = findFormViewElement(child);
    if (found) {
      return found;
    }
  }

  return null;
}

/**
 * form-view スロットを空 div に差し替えた HTML を返す
 *
 * @param html 部品 HTML
 */
function replaceFormViewWithEmptySlot(html: string): string {
  const fragment = parseFragment(html);
  let formView: Element | null = null;

  for (const child of fragment.childNodes) {
    if (!isHtmlElement(child)) {
      continue;
    }

    formView = findFormViewElement(child);
    if (formView) {
      break;
    }
  }

  if (!formView) {
    return html;
  }

  formView.tagName = 'div';
  formView.attrs = formView.attrs.filter(
    (attr) => attr.name !== 'data-shocotte-slot' && attr.name !== 'novalidate',
  );
  formView.attrs.push({ name: 'data-shocotte-slot', value: 'form-view' });
  formView.childNodes = [];

  return fragment.childNodes.map((node) => serializeOuter(node)).join('\n');
}

/**
 * page.form 部品 HTML をシェルと FormView に分割変換する
 *
 * @param options slug・HTML 本文
 */
export function convertFormPageHtml(options: {
  slug: string;
  html: string;
  skipLint?: boolean;
}): FormPageConvertedJsx {
  const formViewElement = findFormViewElementInHtml(options.html);
  const formViewJsxExpression = buildFormViewJsxExpression(options.html);

  if (
    formViewElement === null ||
    listFormPartRowElements(formViewElement as HtmlElement).length === 0
  ) {
    return {
      shellJsx: convertThemePartHtml({
        slug: options.slug,
        partId: 'page.form',
        html: options.html,
        skipLint: options.skipLint,
        formViewJsxExpression,
      }),
      formViewJsx: null,
    };
  }

  const formViewJsx = convertThemePartHtml({
    slug: options.slug,
    partId: 'page.form',
    html: serializeOuter(formViewElement),
    skipLint: true,
  });
  const shellHtml = replaceFormViewWithEmptySlot(options.html);
  const formViewRef = formViewExportNameFromSlug(options.slug);
  const shellJsx = convertThemePartHtml({
    slug: options.slug,
    partId: 'page.form',
    html: shellHtml,
    skipLint: options.skipLint,
    formViewComponentRef: formViewRef,
    formViewJsxExpression,
  });

  return {
    shellJsx,
    formViewJsx,
  };
}

/**
 * page.form の分割変換結果かどうか
 *
 * @param converted 変換結果
 */
export function isFormPageConvertedJsx(
  converted: string | FormPageConvertedJsx,
): converted is FormPageConvertedJsx {
  return typeof converted !== 'string';
}
