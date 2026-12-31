import { PublicEcPriceStack } from '@/components/site/PublicEcPriceStack';
import { fetchPublicEcCurrencyFormat } from '@/lib/ecCurrencyServer';
import {
  publicEcProductImageAlt,
  publicEcProductPrimaryMediaUrl,
} from '@/lib/ecProductMedia';
import { publicEcProductPrices } from '@/lib/ecProducts';
import { detailHrefWithListBack, listHrefForBack } from '@/lib/listBackNav';
import { publicHref } from '@/lib/publicHref';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import {
  EcProductCatalogSearchForm,
  shopCatalogListPath,
} from '@/modules/ec/EcProductCatalogSearchForm';
import type { EcProductListPageProps } from '@/themes/_shared/contracts';
import { PublicPagination } from '@/themes/_shared/PublicPagination';
import Link from 'next/link';

/**
 * 製品既定の公開カタログ一覧（テーマ部品無し時）
 *
 * @param products 公開商品ページャ
 * @param q 検索語
 */
export async function EcProductListPage({
  products,
  q,
}: EcProductListPageProps) {
  const publicI18n = await fetchPublicI18n();
  const ecCurrency = await fetchPublicEcCurrencyFormat();
  const t = createServerPublicTranslate(publicI18n);
  const listPath = shopCatalogListPath(q);
  const listBackHref = listHrefForBack(listPath, products.currentPage);

  return (
    <div className='mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6'>
      <header className='space-y-2'>
        <h1 className='text-2xl font-bold'>{t('ui.ec.catalogTitle')}</h1>
        <p>
          <Link
            href={publicHref('/shop/cart', publicI18n)}
            className='text-sm text-accent hover:underline'
          >
            {t('ui.ec.viewCart')}
          </Link>
        </p>
      </header>
      <EcProductCatalogSearchForm q={q} publicI18n={publicI18n} t={t} />
      <ul className='space-y-3'>
        {products.data.map((product) => {
          const thumbUrl = publicEcProductPrimaryMediaUrl(product.mediaUrls);
          const alt = publicEcProductImageAlt(product);

          return (
            <li
              key={product.id}
              className='flex gap-3 border-b border-border pb-3'
            >
              {thumbUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- CMS メディア URL
                <img
                  src={thumbUrl}
                  alt={alt}
                  className='h-16 w-16 shrink-0 object-contain'
                  data-testid='ec-public-product-list-thumb'
                />
              ) : (
                <div
                  className='h-16 w-16 shrink-0 border border-dashed border-border bg-muted/30'
                  aria-hidden
                  data-testid='ec-public-product-list-thumb-empty'
                />
              )}
              <div className='min-w-0 flex-1'>
                <Link
                  href={publicHref(
                    detailHrefWithListBack(
                      `/shop/products/${product.slug}`,
                      listBackHref,
                    ),
                    publicI18n,
                  )}
                  className='text-lg text-accent hover:underline'
                >
                  {product.name}
                </Link>
                <p className='mt-1 text-sm text-muted'>
                  <PublicEcPriceStack
                    {...publicEcProductPrices(product)}
                    currency={ecCurrency}
                    t={t}
                  />
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      {products.data.length === 0 ? (
        <p className='text-sm text-muted'>
          {q ? t('ui.ec.catalogSearchEmpty') : t('ui.ec.catalogEmpty')}
        </p>
      ) : null}
      <PublicPagination
        listPath={listPath}
        paginator={products}
        locale={publicI18n}
        t={t}
      />
    </div>
  );
}
