/** 公開 EC カタログの Wire 型と取得 */
import { coreFetchOrNull } from '@/lib/api';
import {
  formatEcCurrencyAmount,
  type EcCurrencyFormat,
} from '@/lib/ecCurrency';
import type { PublicEcDiscountOffer } from '@/lib/ecPriceSteps';
import { withListQuery } from '@/lib/pagination';
import type { Paginated } from '@/lib/types';

/** 公開カタログの商品 1 件 */
export type PublicEcProduct = {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  price: number;
  /** 元価格。無いときは price */
  originalPrice?: number;
  /** キャンペーン後。無いときは price */
  campaignPrice?: number;
  /** 個別割引後。無いときは price */
  discountedPrice?: number;
  /** かかっている全体キャンペーン。無いときは null */
  campaignOffer?: PublicEcDiscountOffer | null;
  /** かかっている商品別割引。無いときは null */
  productOffer?: PublicEcDiscountOffer | null;
  stockQuantity: number;
  /** 在庫を減らさない */
  stockUnlimited: boolean;
  /** 1 点以上買えるか */
  inStock: boolean;
  /** 数量欄の上限。無いときは null */
  purchaseQuantityCap: number | null;
  /** 一度に購入できる数。未設定は null */
  maxPurchaseQuantity: number | null;
  taxCategoryId: number | null;
  /** 公開画像 URL 列（0〜3。`/storage/...`。欠損は含めない） */
  mediaUrls: string[];
  fulfillmentType: 'physical' | 'digital';
};

/**
 * 公開商品一覧
 *
 * @param page ページ番号（1 以上）
 * @param q 商品名・説明・デジタル提供案内の検索語
 */
export async function fetchPublicEcProducts(
  page?: number,
  q?: string,
): Promise<Paginated<PublicEcProduct> | null> {
  const path = withListQuery(
    '/public/ec/products',
    { q: q?.trim() ? q.trim() : undefined },
    page !== undefined && Number.isInteger(page) && page >= 1 ? page : 1,
  );

  return coreFetchOrNull<Paginated<PublicEcProduct>>(path);
}

/**
 * 公開商品詳細。未公開・不存在・ec OFF は null
 *
 * @param slug 商品 slug
 */
export async function fetchPublicEcProduct(
  slug: string,
): Promise<PublicEcProduct | null> {
  return coreFetchOrNull<PublicEcProduct>(
    `/public/ec/products/${encodeURIComponent(slug)}`,
  );
}

/**
 * 公開商品の3価格。欠けるときは price
 *
 * @param product 公開商品
 */
export function publicEcProductPrices(product: PublicEcProduct): {
  original: number;
  campaign: number;
  discounted: number;
  campaignOffer: PublicEcDiscountOffer | null;
  productOffer: PublicEcDiscountOffer | null;
} {
  return {
    original: product.originalPrice ?? product.price,
    campaign: product.campaignPrice ?? product.price,
    discounted: product.discountedPrice ?? product.price,
    campaignOffer: product.campaignOffer ?? null,
    productOffer: product.productOffer ?? null,
  };
}

/**
 * 価格を通貨設定どおりに整形する
 *
 * @param price 整数価格
 * @param _locale 互換。通貨の前後には使わない
 * @param format 通貨コードと表示。省略時は JPY を末尾
 */
export function formatPublicEcPrice(
  price: number,
  _locale: string,
  format?: EcCurrencyFormat,
): string {
  return formatEcCurrencyAmount(
    price,
    format?.currencyCode ?? 'JPY',
    format?.currencyDisplay ?? null,
  );
}
