/** ゲスト継続のユニーク領収 SSR 取得 */
import { ApiError, coreFetch } from '@/lib/api';
import type {
  PublicEcOrderDocumentFetchResult,
  PublicEcOrderDocumentPayload,
} from '@/lib/fetchPublicEcOrderDocument';

/**
 * トークン付き公開領収を取得する
 *
 * @param token 領収トークン
 */
export async function fetchPublicEcReceiptByToken(
  token: string,
): Promise<PublicEcOrderDocumentFetchResult> {
  try {
    const data = await coreFetch<PublicEcOrderDocumentPayload>(
      `/public/ec/receipts/${encodeURIComponent(token)}`,
    );

    return { kind: 'ok', data };
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) {
      return { kind: 'unavailable' };
    }
    if (e instanceof ApiError && e.status === 422) {
      return { kind: 'receiptUnavailable' };
    }
    throw e;
  }
}
