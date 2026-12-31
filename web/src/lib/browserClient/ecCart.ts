/** ブラウザからの公開カート API */
import { apiGet, apiMutate } from '@/lib/browserClient/http';
import type { PublicEcCart } from '@/lib/ecCart';
import {
  publicEcCartItemCount,
  publishEcCartItemCount,
} from '@/lib/ecCartItemCount';

/**
 * カート取得
 */
export async function fetchBrowserEcCart(): Promise<PublicEcCart> {
  return apiGet<PublicEcCart>('/public/ec/cart');
}

/**
 * 行追加
 *
 * @param productId 商品 ID
 * @param quantity  追加数量
 */
export async function addBrowserEcCartLine(
  productId: number,
  quantity: number,
): Promise<PublicEcCart> {
  const cart = await apiMutate<PublicEcCart>('POST', '/public/ec/cart/lines', {
    productId,
    quantity,
  });
  if (cart === null) {
    throw new Error('empty cart response');
  }

  publishEcCartItemCount(publicEcCartItemCount(cart.lines));

  return cart;
}

/**
 * 行数量変更（0 で削除）
 *
 * @param productId 商品 ID
 * @param quantity  数量
 */
export async function setBrowserEcCartLineQuantity(
  productId: number,
  quantity: number,
): Promise<PublicEcCart> {
  const cart = await apiMutate<PublicEcCart>(
    'PUT',
    `/public/ec/cart/lines/${productId}`,
    { quantity },
  );
  if (cart === null) {
    throw new Error('empty cart response');
  }

  publishEcCartItemCount(publicEcCartItemCount(cart.lines));

  return cart;
}

/**
 * 行削除
 *
 * @param productId 商品 ID
 */
export async function removeBrowserEcCartLine(
  productId: number,
): Promise<PublicEcCart> {
  const cart = await apiMutate<PublicEcCart>(
    'DELETE',
    `/public/ec/cart/lines/${productId}`,
  );
  if (cart === null) {
    throw new Error('empty cart response');
  }

  publishEcCartItemCount(publicEcCartItemCount(cart.lines));

  return cart;
}
