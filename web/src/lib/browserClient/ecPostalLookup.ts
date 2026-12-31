/** ブラウザからの公開郵便番号検索 API */
import { apiGet } from '@/lib/browserClient/http';
import type { PublicEcPostalLookup } from '@/lib/ecPostalLookup';

/**
 * 郵便番号から住所候補を取得する
 *
 * @param postalCode      郵便番号
 * @param shippingCountry 国コード（任意）
 */
export async function fetchBrowserEcPostalLookup(
  postalCode: string,
  shippingCountry: string | null,
): Promise<PublicEcPostalLookup> {
  const params = new URLSearchParams();
  params.set('postalCode', postalCode);
  if (shippingCountry !== null && shippingCountry.trim() !== '') {
    params.set('shippingCountry', shippingCountry.trim().toUpperCase());
  }

  return apiGet<PublicEcPostalLookup>(
    `/public/ec/postal-lookup?${params.toString()}`,
  );
}
