/**
 * 商品画像の object-cover → object-contain（一覧 bind-src・詳細 map 共通）
 */

import { themeBindSrcExpression } from './catalog-binds';

/**
 * object-cover を object-contain に置き換える
 *
 * @param className Tailwind class 文字列
 */
export function rewriteObjectCoverClass(className: string): string {
  const tokens = className.split(/\s+/).filter((token) => token !== '');
  const next = tokens.map((token) =>
    token === 'object-cover' ? 'object-contain' : token,
  );
  if (!next.includes('object-contain')) {
    next.push('object-contain');
  }

  return next.join(' ');
}

/**
 * className 属性文字列の object-cover を object-contain に置き換える
 *
 * @param classNameAttr className=... 形式
 */
export function rewriteObjectCoverClassNameAttr(classNameAttr: string): string {
  const matchDouble = classNameAttr.match(/^className="([^"]*)"$/);
  if (matchDouble?.[1] !== undefined) {
    return `className=${JSON.stringify(rewriteObjectCoverClass(matchDouble[1]))}`;
  }

  const matchSingle = classNameAttr.match(/^className='([^']*)'$/);
  if (matchSingle?.[1] !== undefined) {
    return `className=${JSON.stringify(rewriteObjectCoverClass(matchSingle[1]))}`;
  }

  return classNameAttr;
}

/**
 * 一覧主画像 bind-src 用に alt／object-contain を揃える
 *
 * @param attrs formatAttributes 結果
 */
export function applyProductPrimaryMediaBindAttrs(attrs: string[]): string[] {
  const withoutAlt = attrs.filter((attr) => !attr.startsWith('alt='));
  withoutAlt.push('alt={product.name || product.slug}');

  return withoutAlt.map((attr) =>
    attr.startsWith('className=')
      ? rewriteObjectCoverClassNameAttr(attr)
      : attr,
  );
}

/**
 * bind-src 属性を JSX src 式へ整形する
 *
 * @param key data-shocotte-bind-src 値
 */
export function formatBindSrcAttribute(key: string): string {
  return `src={${themeBindSrcExpression(key)}}`;
}
