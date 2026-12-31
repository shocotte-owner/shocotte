/** 公開チェックアウトの SSR 取得 */
import { ApiError, coreFetch } from '@/lib/api';
import type {
  PublicEcCheckout,
  PublicEcCheckoutFetchResult,
} from '@/lib/ecCheckout';

/**
 * 公開チェックアウトを取得する（空カート・要ログインは kind で返す）
 */
export async function fetchPublicEcCheckout(): Promise<PublicEcCheckoutFetchResult> {
  try {
    const data = await coreFetch<PublicEcCheckout>('/public/ec/checkout');

    return { kind: 'ok', data };
  } catch (e) {
    if (e instanceof ApiError && e.status === 403) {
      return { kind: 'login_required' };
    }
    if (e instanceof ApiError && e.status === 422) {
      return { kind: 'empty_cart' };
    }
    throw e;
  }
}
