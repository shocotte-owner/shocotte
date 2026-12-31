/** ヘッダーのカート点数を更新するイベント名 */
export const EC_CART_COUNT_EVENT = 'shocotte-ec-cart-count';

/**
 * カート行の数量合計
 *
 * @param lines カート行
 */
export function publicEcCartItemCount(
  lines: readonly { quantity: number }[],
): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

/**
 * ヘッダーへ、今のカート点数を伝える
 *
 * @param count 数量合計
 */
export function publishEcCartItemCount(count: number): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.dispatchEvent(new CustomEvent(EC_CART_COUNT_EVENT, { detail: count }));
}
