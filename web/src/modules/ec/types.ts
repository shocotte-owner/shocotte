import type { EcTaxTreatment } from '@/lib/ecBuyerCountryTax';
import type { PublicEcDiscountOffer } from '@/lib/ecPriceSteps';
import type {
  EcOrderStatus,
  EcOrderStatusDetail,
  EcPaymentMethod,
  EcPaymentStatus,
} from './ecOrderStatus';

export type {
  EcOrderStatus,
  EcOrderStatusDetail,
  EcPaymentMethod,
  EcPaymentStatus,
} from './ecOrderStatus';

/** EC 設定 */
export interface EcSettings {
  guestCheckoutEnabled: boolean;
  cardPaymentEnabled: boolean;
  /** 会員マイページに送付先登録リンクを出すか */
  memberShippingProfileLinkEnabled: boolean;
  /** 購入者の国・地域で消費税を分ける */
  buyerCountryTaxEnabled: boolean;
  /** 既定国が国一覧にあるか（読み取り専用） */
  buyerCountryTaxDefaultCountryListed: boolean;
  /** 国一覧に既定国以外の国があるか（読み取り専用） */
  buyerCountryTaxHasOtherCountry: boolean;
  priceTaxMode: 'inclusive' | 'exclusive';
  shippingMode: 'none' | 'flat' | 'zone';
  shippingFlatAmount: number;
  shippingFreeOverAmount: number | null;
  currencyCode: string;
  /** 記号・名称。未設定は null（コードを末尾） */
  currencyDisplay: 'symbol' | 'name' | null;
  /** 送付先の既定国コード（ISO 2 文字） */
  defaultCountryCode: string;
  /** 国コードをキー、言語ごとの国名を値にした一覧 */
  shippingCountryOptions: Record<string, Record<string, string>>;
  shopProductsPerPage: number;
  bankTransferBankName: string;
  bankTransferBranchName: string;
  bankTransferAccountType: string;
  bankTransferAccountNumber: string;
  bankTransferAccountHolder: string;
  bankTransferInstructions: Record<string, string>;
  /** 注文確定前に案内を出す */
  checkoutLegalNoticeEnabled: boolean;
  /** 案内 HTML（locale マップ） */
  checkoutLegalNoticeBody: Record<string, string>;
  /** 全体キャンペーン。未設定は null */
  campaignDiscountType: 'percent' | 'amount' | null;
  campaignDiscountPercent: string | null;
  campaignDiscountAmount: number | null;
  campaignStartsOn: string | null;
  campaignEndsOn: string | null;
  campaignBannerMediaId: number | null;
  /** 表示用。保存対象ではない */
  campaignBannerMediaPath: string | null;
  campaignBannerText: Record<string, string>;
  /** 価格の先頭に出すキャンペーン表示名 */
  campaignDiscountLabel: Record<string, string>;
}

/** 税区分 */
export interface EcTaxCategory {
  id: number;
  name: string;
  ratePercent: string;
}

/** 配送ゾーン */
export interface EcShippingZone {
  id: number;
  name: string;
  amount: number;
}

/** 管理注文一覧行 */
export interface EcOrderSummary {
  id: number;
  orderNumber: string;
  userId: number | null;
  userName: string | null;
  status: EcOrderStatus;
  statusDetail: EcOrderStatusDetail | null;
  contactEmail: string;
  contactName: string | null;
  currencyCode: string;
  totalAmount: number;
  createdAt: string | null;
}

/** 管理注文明細行 */
export interface EcOrderItem {
  id: number;
  productId: number | null;
  productSlug: string;
  productName: Record<string, string> | null;
  fulfillmentType: 'physical' | 'digital';
  digitalAccessHtml: Record<string, string> | null;
  unitPrice: number;
  /** 確定時の元単価。古い注文は null */
  originalUnitPrice: number | null;
  /** 確定時のキャンペーン後単価 */
  campaignUnitPrice: number | null;
  /** 確定時の個別割引後単価 */
  discountedUnitPrice: number | null;
  /** 確定時に個別割引が付いた個数 */
  individuallyDiscountedQuantity: number | null;
  /** 確定時のキャンペーン指定。無い注文は null */
  campaignOffer: PublicEcDiscountOffer | null;
  /** 確定時の商品別割引。無い注文は null */
  productOffer: PublicEcDiscountOffer | null;
  quantity: number;
  taxCategoryName: string | null;
  taxRatePercent: string | number | null;
  lineSubtotal: number;
  lineTaxAmount: number;
}

/** 管理注文の決済記録 */
export interface EcOrderPayment {
  id: number;
  method: EcPaymentMethod | string;
  status: EcPaymentStatus | string;
  amount: number;
  currencyCode: string;
  providerReference: string | null;
  paidAt: string | null;
}

/** 管理注文詳細 */
export interface EcOrderDetail extends EcOrderSummary {
  shippingAddressLine1: string | null;
  shippingPostalCode: string | null;
  shippingCountry: string | null;
  shippingZoneName: string | null;
  /** 購入者が申告した国・地域。尋ねない店と古い注文は null */
  buyerCountry: string | null;
  /** 購入者の国による消費税の扱い */
  taxTreatment: EcTaxTreatment;
  /** 購入者自由入力（任意） */
  buyerNote: string | null;
  priceTaxMode: 'inclusive' | 'exclusive';
  subtotalAmount: number;
  taxAmount: number;
  shippingAmount: number;
  /** 運用者備考（管理専用） */
  adminNote: string | null;
  updatedAt: string | null;
  items: EcOrderItem[];
  payments: EcOrderPayment[];
}

/** 商品（管理 Wire） */
export interface EcProduct {
  id: number;
  slug: string;
  name: Record<string, string> | string | null;
  description: Record<string, string> | string | null;
  price: number;
  isPublished: boolean;
  stockQuantity: number;
  /** 在庫を減らさない */
  stockUnlimited: boolean;
  /** 一度に購入できる数。未設定は null */
  maxPurchaseQuantity: number | null;
  /** 個別割引。未設定は null */
  discountType: 'percent' | 'amount' | null;
  discountPercent: string | null;
  discountAmount: number | null;
  discountQuantityLimit: number | null;
  /** 公開価格の先頭に出す表示名 */
  discountLabel: Record<string, string> | string | null;
  taxCategoryId: number | null;
  /** 順序付きメディア ID（最大 3） */
  mediaIds: number[];
  /** 存在するメディアの path（欠損は落とす） */
  mediaPaths: string[];
  fulfillmentType: 'physical' | 'digital';
  digitalAccessHtml: Record<string, string> | string | null;
}

/** 商品あたりの画像枚数上限 */
export const EC_PRODUCT_MEDIA_MAX = 3;

/** 商品フォーム上の 1 枚分 */
export type EcProductMediaItem = {
  id: number;
  path: string;
};

/** 商品フォームの編集 state */
export interface EcProductFormState {
  id?: number;
  slug: string;
  nameMap: Record<string, string>;
  descriptionMap: Record<string, string>;
  price: string;
  isPublished: boolean;
  stockQuantity: string;
  stockUnlimited: boolean;
  /** 空文字は未設定 */
  maxPurchaseQuantity: string;
  /** 空文字は割引なし */
  discountType: '' | 'percent' | 'amount';
  discountPercent: string;
  discountAmount: string;
  discountQuantityLimit: string;
  discountLabelMap: Record<string, string>;
  taxCategoryId: string;
  mediaItems: EcProductMediaItem[];
  fulfillmentType: 'physical' | 'digital';
  digitalAccessHtmlMap: Record<string, string>;
}

/** 売上集計の決済手段別内訳 */
export interface EcSalesReportMethodBreakdown {
  method: string;
  orderCount: number;
  totalAmount: number;
}

/** 売上期間集計 */
export interface EcSalesReport {
  from: string;
  to: string;
  currencyCode: string;
  orderCount: number;
  totalAmount: number;
  byPaymentMethod: EcSalesReportMethodBreakdown[];
}

/** 経理決済一覧行 */
export interface EcReportPaymentRow {
  id: number;
  method: string;
  status: string;
  amount: number;
  currencyCode: string;
  providerReference: string | null;
  paidAt: string | null;
  orderId: number;
  orderNumber: string | null;
  /** 確定時の明細内訳 */
  items?: Array<{
    originalUnitPrice: number | null;
    campaignUnitPrice: number | null;
    discountedUnitPrice: number | null;
    individuallyDiscountedQuantity: number | null;
    campaignOffer: PublicEcDiscountOffer | null;
    productOffer: PublicEcDiscountOffer | null;
    quantity: number;
    lineSubtotal: number;
  }>;
}
