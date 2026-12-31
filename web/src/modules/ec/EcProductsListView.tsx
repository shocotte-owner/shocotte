import { AdminLink } from '@/components/admin/AdminLink';
import type { AdminOrderControls } from '@/components/admin/AdminOrderRowActions';
import {
  AdminBadge,
  AdminDesktopOnly,
  AdminListCard,
  AdminMobileList,
  AdminTable,
  AdminTableBody,
  AdminTableHead,
  AdminTableTd,
  AdminTableTh,
} from '@/components/admin/ui';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { adminDetailHrefWithListBack } from '@/lib/adminListBackNav';
import { adminMediaPublicUrl } from '@/lib/adminMediaHelpers';
import {
  resolveTranslatableString,
  wireToLocaleMap,
} from '@/lib/translatableContent';
import { EcProductRowActions } from '@/modules/ec/EcProductRowActions';
import type { EcProduct } from '@/modules/ec/types';

/** 一覧の在庫。無制限のときはその文言 */
function listedStock(product: EcProduct, t: AdminTranslateFn): string {
  if (product.stockUnlimited) {
    return t('ui.ec.stockUnlimitedValue');
  }

  return String(product.stockQuantity);
}

/** 商品名を一覧表示用に解決する */
export function displayProductName(product: EcProduct, locale: string): string {
  const map = wireToLocaleMap(product.name, locale);
  return resolveTranslatableString(map, locale, locale) || product.slug;
}

/** 主画像 path（無ければ null） */
function primaryMediaPath(product: EcProduct): string | null {
  const path = product.mediaPaths?.[0];
  return path !== undefined && path !== '' ? path : null;
}

/** 一覧用サムネ（全体表示・未設定は空枠） */
function EcProductListThumb({
  product,
  locale,
}: {
  product: EcProduct;
  locale: string;
}) {
  const path = primaryMediaPath(product);
  const alt = displayProductName(product, locale);

  if (path === null) {
    return (
      <div
        className='h-12 w-12 shrink-0 rounded border border-dashed border-slate-300 bg-slate-50'
        aria-hidden
        data-testid='ec-product-list-thumb-empty'
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- 管理一覧サムネ
    <img
      src={adminMediaPublicUrl(path)}
      alt={alt}
      className='h-12 w-12 shrink-0 rounded border border-slate-200 object-contain'
      data-testid='ec-product-list-thumb'
    />
  );
}

/** 商品一覧（モバイルカード＋デスクトップ表） */
export function EcProductsListView({
  items,
  listHref,
  locale,
  busy,
  onDelete,
  t,
  order,
}: {
  items: EcProduct[];
  listHref: string;
  locale: string;
  busy: boolean;
  onDelete: (product: EcProduct) => void;
  t: AdminTranslateFn;
  order?: AdminOrderControls;
}) {
  return (
    <>
      <EcProductsMobileCards
        items={items}
        listHref={listHref}
        locale={locale}
        busy={busy}
        onDelete={onDelete}
        t={t}
        order={order}
      />
      <EcProductsDesktopTable
        items={items}
        listHref={listHref}
        locale={locale}
        busy={busy}
        onDelete={onDelete}
        t={t}
        order={order}
      />
    </>
  );
}

/** モバイル向け商品カード一覧 */
function EcProductsMobileCards({
  items,
  listHref,
  locale,
  busy,
  onDelete,
  t,
  order,
}: {
  items: EcProduct[];
  listHref: string;
  locale: string;
  busy: boolean;
  onDelete: (product: EcProduct) => void;
  t: AdminTranslateFn;
  order?: AdminOrderControls;
}) {
  return (
    <AdminMobileList>
      {items.map((product) => {
        const editHref = adminDetailHrefWithListBack(
          `/admin/ec/products/${product.id}`,
          listHref,
        );

        return (
          <AdminListCard
            key={product.id}
            title={
              <div className='flex items-start gap-3'>
                <EcProductListThumb product={product} locale={locale} />
                <span className='min-w-0 font-medium text-slate-900'>
                  {displayProductName(product, locale)}
                </span>
              </div>
            }
            subtitle={`${t('ui.ec.productStock')}: ${listedStock(product, t)} / ${t('ui.ec.productPrice')}: ${product.price}`}
            badge={
              <AdminBadge>
                {product.isPublished
                  ? t('ui.ec.productPublished')
                  : t('ui.ec.productDraft')}
              </AdminBadge>
            }
            meta={t('ui.common.slugWithValue', { slug: product.slug })}
            actions={
              <EcProductRowActions
                product={product}
                editHref={editHref}
                busy={busy}
                onDelete={onDelete}
                order={order}
                t={t}
              />
            }
          />
        );
      })}
    </AdminMobileList>
  );
}

/** デスクトップ向け商品表 */
function EcProductsDesktopTable({
  items,
  listHref,
  locale,
  busy,
  onDelete,
  t,
  order,
}: {
  items: EcProduct[];
  listHref: string;
  locale: string;
  busy: boolean;
  onDelete: (product: EcProduct) => void;
  t: AdminTranslateFn;
  order?: AdminOrderControls;
}) {
  return (
    <AdminDesktopOnly>
      <AdminTable>
        <AdminTableHead>
          <tr>
            <AdminTableTh>{t('ui.ec.productMedia')}</AdminTableTh>
            <AdminTableTh>{t('ui.ec.productName')}</AdminTableTh>
            <AdminTableTh>{t('ui.ec.productPrice')}</AdminTableTh>
            <AdminTableTh>{t('ui.ec.productStock')}</AdminTableTh>
            <AdminTableTh>{t('ui.forms.status')}</AdminTableTh>
            <AdminTableTh>{t('ui.common.actions')}</AdminTableTh>
          </tr>
        </AdminTableHead>
        <AdminTableBody>
          {items.map((product) => {
            const editHref = adminDetailHrefWithListBack(
              `/admin/ec/products/${product.id}`,
              listHref,
            );

            return (
              <tr key={product.id}>
                <AdminTableTd>
                  <EcProductListThumb product={product} locale={locale} />
                </AdminTableTd>
                <AdminTableTd>
                  {order ? (
                    <span className='font-medium text-slate-900'>
                      {displayProductName(product, locale)}
                    </span>
                  ) : (
                    <AdminLink
                      href={editHref}
                      className='font-medium text-slate-900 hover:underline'
                    >
                      {displayProductName(product, locale)}
                    </AdminLink>
                  )}
                  <p className='text-xs text-slate-500'>
                    {t('ui.common.slugWithValue', { slug: product.slug })}
                  </p>
                </AdminTableTd>
                <AdminTableTd>{product.price}</AdminTableTd>
                <AdminTableTd>{listedStock(product, t)}</AdminTableTd>
                <AdminTableTd>
                  <AdminBadge>
                    {product.isPublished
                      ? t('ui.ec.productPublished')
                      : t('ui.ec.productDraft')}
                  </AdminBadge>
                </AdminTableTd>
                <AdminTableTd>
                  <EcProductRowActions
                    product={product}
                    editHref={editHref}
                    busy={busy}
                    onDelete={onDelete}
                    order={order}
                    t={t}
                  />
                </AdminTableTd>
              </tr>
            );
          })}
        </AdminTableBody>
      </AdminTable>
    </AdminDesktopOnly>
  );
}
