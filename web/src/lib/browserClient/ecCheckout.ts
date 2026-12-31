/** ブラウザからの公開チェックアウト API */
import { apiGet, apiMutate } from '@/lib/browserClient/http';
import type { PublicEcCheckout, PublicEcCheckoutDraft } from '@/lib/ecCheckout';

/**
 * チェックアウト取得
 */
export async function fetchBrowserEcCheckout(): Promise<PublicEcCheckout> {
  return apiGet<PublicEcCheckout>('/public/ec/checkout');
}

/**
 * チェックアウト下書き更新
 *
 * @param draft 下書き（Wire camel）
 */
export async function updateBrowserEcCheckout(
  draft: PublicEcCheckoutDraft,
): Promise<PublicEcCheckout> {
  const next = await apiMutate<PublicEcCheckout>('PUT', '/public/ec/checkout', {
    contactEmail: draft.contactEmail,
    contactName: draft.contactName,
    shippingAddressLine1: draft.shippingAddressLine1,
    shippingPostalCode: draft.shippingPostalCode,
    shippingCountry: draft.shippingCountry,
    shippingZoneId: draft.shippingZoneId,
    buyerNote: draft.buyerNote,
    buyerCountry: draft.buyerCountry,
  });
  if (next === null) {
    throw new Error('empty checkout response');
  }

  return next;
}
