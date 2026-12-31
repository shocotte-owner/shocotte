/** 会員向け EC 注文履歴の Wire・SSR 取得 */
import { ApiError, coreFetch, coreFetchOrNull } from '@/lib/api';
import type { PublicEcOrder } from '@/lib/ecOrder';
import type {
  PublicEcOrderDocumentFetchResult,
  PublicEcOrderDocumentPayload,
} from '@/lib/fetchPublicEcOrderDocument';
import type { Paginated } from '@/lib/types';
import type { EcOrderDocumentKind } from '@/modules/ec/EcOrderDocumentPrintBody';

/** 会員注文一覧の 1 行 */
export type PublicEcMemberOrderSummary = {
  orderNumber: string;
  status: string;
  statusDetail: string | null;
  currencyCode: string;
  totalAmount: number;
  createdAt: string | null;
};

/**
 * 自分の注文一覧（ページネーション）
 *
 * @param page ページ番号（1 以上）
 */
export async function fetchPublicMemberEcOrders(
  page?: number,
): Promise<Paginated<PublicEcMemberOrderSummary> | null> {
  const query =
    page !== undefined && Number.isInteger(page) && page >= 1
      ? `?page=${page}`
      : '';

  try {
    return await coreFetch<Paginated<PublicEcMemberOrderSummary>>(
      `/public/ec/member/orders${query}`,
    );
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
      return null;
    }
    if (e instanceof ApiError && e.status === 404) {
      return null;
    }
    throw e;
  }
}

/**
 * 自分の注文詳細。他者・無しは null
 *
 * @param orderNumber 注文番号
 */
export async function fetchPublicMemberEcOrder(
  orderNumber: string,
): Promise<PublicEcOrder | null> {
  return coreFetchOrNull<PublicEcOrder>(
    `/public/ec/member/orders/${encodeURIComponent(orderNumber)}`,
  );
}

/**
 * 自分の注文の通常帳票
 *
 * @param orderNumber  注文番号
 * @param documentKind 種別
 */
export async function fetchPublicMemberEcOrderDocument(
  orderNumber: string,
  documentKind: EcOrderDocumentKind,
): Promise<PublicEcOrderDocumentFetchResult> {
  try {
    const data = await coreFetch<PublicEcOrderDocumentPayload>(
      `/public/ec/member/orders/${encodeURIComponent(orderNumber)}/documents/${documentKind}`,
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
