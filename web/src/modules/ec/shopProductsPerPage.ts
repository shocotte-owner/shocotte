/** 公開ショップ一覧の 1 ページ件数（Core ShopProductsPerPage と揃える） */
export const SHOP_PRODUCTS_PER_PAGE_DEFAULT = 20;

/** 最小件数 */
export const SHOP_PRODUCTS_PER_PAGE_MIN = 1;

/** 最大件数 */
export const SHOP_PRODUCTS_PER_PAGE_MAX = 100;

/**
 * 範囲内の件数か
 *
 * @param value 件数
 */
export function isShopProductsPerPageInRange(value: number): boolean {
  return (
    Number.isInteger(value) &&
    value >= SHOP_PRODUCTS_PER_PAGE_MIN &&
    value <= SHOP_PRODUCTS_PER_PAGE_MAX
  );
}

/**
 * Wire / 下書きの件数を範囲内へ正規化する（不正は既定）
 *
 * @param value 生の件数
 */
export function normalizeShopProductsPerPage(value: unknown): number {
  if (typeof value === 'number' && isShopProductsPerPageInRange(value)) {
    return value;
  }

  if (typeof value === 'string' && /^\d+$/.test(value)) {
    const parsed = Number.parseInt(value, 10);
    if (isShopProductsPerPageInRange(parsed)) {
      return parsed;
    }
  }

  return SHOP_PRODUCTS_PER_PAGE_DEFAULT;
}
