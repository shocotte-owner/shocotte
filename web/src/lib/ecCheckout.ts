/** 公開 EC チェックアウトの Wire 型 */

import type { PublicEcCart } from '@/lib/ecCart';

/** 配送ゾーン 1 件 */
export type PublicEcShippingZone = {
  id: number;
  name: string;
  amount: number;
};

/** チェックアウト下書き */
export type PublicEcCheckoutDraft = {
  contactEmail: string;
  contactName: string | null;
  shippingAddressLine1: string | null;
  shippingPostalCode: string | null;
  shippingCountry: string | null;
  shippingZoneId: number | null;
  buyerNote: string | null;
  /** 購入者が申告した国・地域。未選択は null */
  buyerCountry: string | null;
};

/** 公開チェックアウト全体 */
export type PublicEcCheckout = {
  guestCheckoutEnabled: boolean;
  draft: PublicEcCheckoutDraft;
  cart: PublicEcCart;
  requiresShipping: boolean;
  postalLookupAvailable: boolean;
  defaultCountryCode: string;
  /** 購入者の国・地域を尋ねて消費税を分けるか */
  buyerCountryTaxEnabled: boolean;
  /** 国コードをキー、言語ごとの国名を値にした一覧 */
  shippingCountryOptions: Record<string, Record<string, string>>;
  shippingZones: PublicEcShippingZone[];
  /** 注文確定前の案内 HTML。出さないときは null */
  checkoutLegalNoticeHtml: string | null;
};

/** SSR 取得結果 */
export type PublicEcCheckoutFetchResult =
  | { kind: 'ok'; data: PublicEcCheckout }
  | { kind: 'empty_cart' }
  | { kind: 'login_required' };
