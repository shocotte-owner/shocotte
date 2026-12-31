/**
 * EC 商品詳細 product-media（mediaUrls map）の取込変換
 */
import {
  firstDirectElementChild,
  formatAttributeText,
  formatAttributes,
  readClassName,
  wrapElementWithChildren,
  type HtmlElement,
} from './convert-part-html-elements';
import {
  rewriteObjectCoverClass,
  rewriteObjectCoverClassNameAttr,
} from './convert-part-html-object-contain';

/**
 * EC 商品詳細の mediaUrls 枠（0〜3・object-contain・alt＝商品名）を JSX へ変換する
 *
 * @param element product-media 枠の根要素
 * @param slug テーマ slug
 */
export function convertEcProductMediaSlot(
  element: HtmlElement,
  slug: string,
): string[] {
  if (isEcProductMediaCarousel(element)) {
    return [formatEcProductCarouselJsx(element)];
  }

  if (element.tagName.toLowerCase() === 'img') {
    return [
      `{(product.mediaUrls ?? []).map((mediaUrl, mediaIndex) => (${formatEcProductMediaImgJsx(element, slug)}))}`,
    ];
  }

  const child = firstDirectElementChild(element);
  const mediaImg =
    child !== null && child.tagName.toLowerCase() === 'img' ? child : null;
  const mappedImg =
    mediaImg !== null
      ? formatEcProductMediaImgJsx(mediaImg, slug)
      : '<img key={mediaIndex} className="max-h-80 w-full object-contain" alt={product.name || product.slug} src={mediaUrl} />';
  const attrText = formatAttributeText(element, slug);

  return wrapElementWithChildren(element.tagName, attrText, [
    `{(product.mediaUrls ?? []).map((mediaUrl, mediaIndex) => (${mappedImg}))}`,
  ]);
}

/**
 * カルーセル指定（data-shocotte-product-media="carousel"）か
 *
 * @param element product-media 枠
 */
function isEcProductMediaCarousel(element: HtmlElement): boolean {
  return (
    readProductMediaMode(element) === 'carousel' ||
    readProductMediaMode(firstDirectElementChild(element)) === 'carousel'
  );
}

/**
 * data-shocotte-product-media の値を返す
 *
 * @param element 対象要素。無いときは null
 */
function readProductMediaMode(element: HtmlElement | null): string {
  if (element === null) {
    return '';
  }

  return (
    element.attrs.find((attr) => attr.name === 'data-shocotte-product-media')
      ?.value ?? ''
  );
}

/**
 * カルーセル部品の JSX（枠 class はテーマ。枚の切り替えは製品）
 *
 * @param element 見た目 class を持つ要素
 */
function formatEcProductCarouselJsx(element: HtmlElement): string {
  const source =
    element.tagName.toLowerCase() === 'img'
      ? element
      : (firstDirectElementChild(element) ?? element);
  const className = rewriteObjectCoverClass(readClassName(source));

  return `<PublicEcProductCarousel urls={product.mediaUrls ?? []} alt={product.name || product.slug} className=${JSON.stringify(className)} />`;
}

/**
 * product-media 用 img の JSX（src／alt／object-contain）を組み立てる
 *
 * @param element img 要素
 * @param slug テーマ slug
 */
function formatEcProductMediaImgJsx(
  element: HtmlElement,
  slug: string,
): string {
  const attrs = formatAttributes(element, slug)
    .filter((attr) => !attr.startsWith('src=') && !attr.startsWith('alt='))
    .map((attr) =>
      attr.startsWith('className=')
        ? rewriteObjectCoverClassNameAttr(attr)
        : attr,
    );
  attrs.unshift('key={mediaIndex}');
  attrs.push('alt={product.name || product.slug}');
  attrs.push('src={mediaUrl}');

  // noinspection HtmlRequiredAltAttribute
  return `<img ${attrs.join(' ')} />`;
}
