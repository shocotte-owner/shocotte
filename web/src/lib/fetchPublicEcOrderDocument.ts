/** 公開通常帳票の SSR 取得 */
import { ApiError, coreFetch } from '@/lib/api';
import type { PublicEcOrder } from '@/lib/ecOrder';
import type { EcOrderDocumentKind } from '@/modules/ec/EcOrderDocumentPrintBody';

/** 公開帳票 API 応答 */
export type PublicEcOrderDocumentPayload = {
  kind: EcOrderDocumentKind;
  order: PublicEcOrder;
};

/** 公開帳票取得結果 */
export type PublicEcOrderDocumentFetchResult =
  | { kind: 'ok'; data: PublicEcOrderDocumentPayload }
  | { kind: 'unavailable' }
  | { kind: 'receiptUnavailable' };

/**
 * セッション付き公開帳票を取得する
 */
export async function fetchPublicEcOrderDocument(
  documentKind: EcOrderDocumentKind,
): Promise<PublicEcOrderDocumentFetchResult> {
  try {
    const data = await coreFetch<PublicEcOrderDocumentPayload>(
      `/public/ec/order-complete/documents/${documentKind}`,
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
