import { EcAddToCartClient } from '@/components/site/EcAddToCartClient';
import { PublicEcPriceStack } from '@/components/site/PublicEcPriceStack';
import { fetchPublicEcCurrencyFormat } from '@/lib/ecCurrencyServer';
import { publicEcProductImageAlt } from '@/lib/ecProductMedia';
import { publicEcProductPrices, type PublicEcProduct } from '@/lib/ecProducts';
import { sanitizeHtml } from '@/lib/html';
import { publicHref } from '@/lib/publicHref';
import type { PublicTranslateFn } from '@/lib/publicI18nHelpers';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import type { EcProductDetailPageProps } from '@/themes/_shared/contracts';
import Link from 'next/link';

/**
 * 製品既定の公開商品詳細（テーマ部品無し時）
 *
 * @param product 公開商品
 * @param backHref カタログ戻り先（page／q 保持済み）
 */
export async function EcProductDetailPage({
  product,
  backHref,
}: EcProductDetailPageProps) {
  const publicI18n = await fetchPublicI18n();
  const ecCurrency = await fetchPublicEcCurrencyFormat();
  const t = createServerPublicTranslate(publicI18n);
  const prices = publicEcProductPrices(product);
  const stockLabel = publicStockLabel(product, t);
  const alt = publicEcProductImageAlt(product);
  const mediaUrls = product.mediaUrls ?? [];
  const descriptionHtml = product.description
    ? await sanitizeHtml(product.description)
    : '';

  return (
    <div className='mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6'>
      <p className='flex flex-wrap gap-x-4 gap-y-1 text-sm'>
        <Link href={backHref} className='text-accent hover:underline'>
          {t('ui.ec.backToCatalog')}
        </Link>
        <Link
          href={publicHref('/shop/cart', publicI18n)}
          className='text-accent hover:underline'
        >
          {t('ui.ec.viewCart')}
        </Link>
      </p>
      <header className='space-y-2'>
        <h1 className='text-2xl font-bold'>{product.name}</h1>
        <p className='text-lg'>
          <PublicEcPriceStack {...prices} currency={ecCurrency} t={t} />
        </p>
        <p className='text-sm text-muted'>{stockLabel}</p>
      </header>
      {mediaUrls.length > 0 ? (
        <div className='space-y-3' data-testid='ec-public-product-media'>
          {mediaUrls.map((url) => (
            // eslint-disable-next-line @next/next/no-img-element -- CMS メディア URL
            <img
              key={url}
              src={url}
              alt={alt}
              className='max-h-80 w-full object-contain'
            />
          ))}
        </div>
      ) : null}
      {descriptionHtml ? (
        <div
          className='prose-theme max-w-none text-muted'
          dangerouslySetInnerHTML={{ __html: descriptionHtml }}
        />
      ) : null}
      {product.inStock ? (
        <EcAddToCartClient
          productId={product.id}
          maxQuantity={product.purchaseQuantityCap}
        />
      ) : null}
    </div>
  );
}

/**
 * 公開商品の在庫表示。買えるかは API の値を使う
 *
 * @param product 公開商品
 * @param t 公開の文言
 */
function publicStockLabel(
  product: PublicEcProduct,
  t: PublicTranslateFn,
): string {
  if (!product.inStock) {
    return t('ui.ec.soldOut');
  }

  if (product.stockUnlimited) {
    return t('ui.ec.inStockUnlimited');
  }

  return t('ui.ec.inStock', { count: product.stockQuantity });
}
