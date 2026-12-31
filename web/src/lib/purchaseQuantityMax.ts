/**
 * 数量欄で選べる最大数
 *
 * 未設定なら在庫数。設定があれば在庫数と設定値のうち小さい方
 *
 * @param stockQuantity        在庫数
 * @param maxPurchaseQuantity  一度に購入できる数。未設定は null
 */
export function purchaseQuantityMax(
  stockQuantity: number,
  maxPurchaseQuantity: number | null,
): number {
  if (maxPurchaseQuantity === null) {
    return stockQuantity;
  }

  return Math.min(stockQuantity, maxPurchaseQuantity);
}
