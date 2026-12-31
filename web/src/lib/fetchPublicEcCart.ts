/** 公開カートの SSR 取得 */
import { coreFetch } from '@/lib/api';
import type { PublicEcCart } from '@/lib/ecCart';

/**
 * 公開カートを取得する（空カートもオブジェクト）
 */
export async function fetchPublicEcCart(): Promise<PublicEcCart> {
  return coreFetch<PublicEcCart>('/public/ec/cart');
}
