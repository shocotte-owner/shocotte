/** 公開注文完了の SSR 取得 */
import { ApiError, coreFetch } from '@/lib/api';
import type {
  PublicEcOrder,
  PublicEcOrderCompleteFetchResult,
} from '@/lib/ecOrder';

/**
 * セッション付き注文完了を取得する（無しは unavailable）
 */
export async function fetchPublicEcOrderComplete(): Promise<PublicEcOrderCompleteFetchResult> {
  try {
    const data = await coreFetch<PublicEcOrder>('/public/ec/order-complete');

    return { kind: 'ok', data };
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) {
      return { kind: 'unavailable' };
    }
    throw e;
  }
}
