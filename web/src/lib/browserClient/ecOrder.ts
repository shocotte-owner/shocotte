/** ブラウザからの公開注文 API */
import { apiGet, apiMutate } from '@/lib/browserClient/http';
import { publishEcCartItemCount } from '@/lib/ecCartItemCount';
import type { PublicEcOrder } from '@/lib/ecOrder';

/**
 * 注文を確定する
 *
 * @param clientToken 二重送信防止用（任意）
 */
export async function placeBrowserEcOrder(
  clientToken: string | null,
): Promise<PublicEcOrder> {
  const body =
    clientToken !== null && clientToken !== '' ? { clientToken } : {};
  const next = await apiMutate<PublicEcOrder>(
    'POST',
    '/public/ec/orders',
    body,
  );
  if (next === null) {
    throw new Error('empty place order response');
  }

  publishEcCartItemCount(0);

  return next;
}

/**
 * セッション付き注文完了を取得する
 */
export async function fetchBrowserEcOrderComplete(): Promise<PublicEcOrder> {
  return apiGet<PublicEcOrder>('/public/ec/order-complete');
}

/** ゲスト注文の会員紐付け結果 */
export type EcGuestOrderAttachResult = {
  attached: boolean;
  orderNumber: string | null;
};

/** ゲスト注文の昇格待ち記録結果 */
export type EcGuestOrderPendingAttachResult = {
  remembered: boolean;
  orderNumber: string | null;
};

/**
 * 完了セッション注文に会員昇格待ちメールを残す
 *
 * @param email 登録メール
 */
export async function rememberBrowserEcGuestOrderPendingAttach(
  email: string,
): Promise<EcGuestOrderPendingAttachResult> {
  const next = await apiMutate<EcGuestOrderPendingAttachResult>(
    'POST',
    '/public/ec/order-complete/pending-member-attach',
    { email },
  );
  if (next === null) {
    throw new Error('empty guest order pending attach response');
  }

  return next;
}

/**
 * 完了セッション／仮紐づけの当該ゲスト注文を会員へ紐付ける
 */
export async function attachBrowserEcGuestOrder(): Promise<EcGuestOrderAttachResult> {
  const next = await apiMutate<EcGuestOrderAttachResult>(
    'POST',
    '/public/ec/order-complete/attach-member',
    {},
  );
  if (next === null) {
    throw new Error('empty guest order attach response');
  }

  return next;
}
