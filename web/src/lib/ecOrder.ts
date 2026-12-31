/** 公開 EC 注文の Wire 型 */

import type { EcTaxTreatment } from '@/lib/ecBuyerCountryTax';

/** 振込案内（訪問者向け） */
export type PublicEcBankTransfer = {
  bankName: string;
  branchName: string;
  accountType: string;
  accountNumber: string;
  accountHolder: string;
  instructions: string;
};

/** 注文明細 1 行 */
export type PublicEcOrderItem = {
  productId: number | null;
  productSlug: string;
  productName: string;
  fulfillmentType: 'physical' | 'digital';
  digitalAccessHtml?: string | null;
  unitPrice: number;
  quantity: number;
  taxCategoryName: string | null;
  taxRatePercent: string;
  lineSubtotal: number;
  lineTaxAmount: number;
};

/** 決済 1 行 */
export type PublicEcOrderPayment = {
  method: string;
  status: string;
  amount: number;
  currencyCode: string;
};

/** 公開注文（確定応答・完了取得） */
export type PublicEcOrder = {
  id: number;
  orderNumber: string;
  status: string;
  statusDetail: string | null;
  contactEmail: string;
  contactName: string | null;
  shippingAddressLine1: string | null;
  shippingPostalCode: string | null;
  shippingCountry: string | null;
  shippingZoneName: string | null;
  currencyCode: string;
  priceTaxMode: string;
  /** 購入者の国・地域。機能が OFF の店と、それより前の注文は null */
  buyerCountry: string | null;
  /** 購入者の国・地域による消費税の扱い */
  taxTreatment: EcTaxTreatment;
  subtotalAmount: number;
  taxAmount: number;
  shippingAmount: number;
  totalAmount: number;
  buyerNote: string | null;
  items: PublicEcOrderItem[];
  payments: PublicEcOrderPayment[];
  bankTransfer: PublicEcBankTransfer;
};

/** 注文完了 SSR 取得結果 */
export type PublicEcOrderCompleteFetchResult =
  { kind: 'ok'; data: PublicEcOrder } | { kind: 'unavailable' };
