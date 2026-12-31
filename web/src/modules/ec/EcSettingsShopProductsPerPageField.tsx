import { AdminFieldError, AdminInput, AdminLabel } from '@/components/admin/ui';
import {
  SHOP_PRODUCTS_PER_PAGE_DEFAULT,
  SHOP_PRODUCTS_PER_PAGE_MAX,
  SHOP_PRODUCTS_PER_PAGE_MIN,
  normalizeShopProductsPerPage,
} from '@/modules/ec/shopProductsPerPage';
import type { EcSettings } from '@/modules/ec/types';

/** 公開ショップ一覧の 1 ページ件数 */
export function EcSettingsShopProductsPerPageField({
  form,
  disabled,
  fieldErrors,
  onPatch,
  t,
}: {
  form: EcSettings;
  disabled: boolean;
  fieldErrors: Record<string, string>;
  onPatch: <K extends keyof EcSettings>(key: K, value: EcSettings[K]) => void;
  t: (key: string) => string;
}) {
  return (
    <div>
      <AdminLabel htmlFor='ec-shop-products-per-page'>
        {t('ui.ec.shopProductsPerPage')}
      </AdminLabel>
      <AdminInput
        id='ec-shop-products-per-page'
        type='number'
        min={SHOP_PRODUCTS_PER_PAGE_MIN}
        max={SHOP_PRODUCTS_PER_PAGE_MAX}
        value={String(form.shopProductsPerPage)}
        className='w-full sm:max-w-xs'
        disabled={disabled}
        error={fieldErrors.shopProductsPerPage}
        onChange={(e) => {
          const raw = e.target.value.trim();
          if (raw === '') {
            onPatch('shopProductsPerPage', SHOP_PRODUCTS_PER_PAGE_DEFAULT);

            return;
          }

          const parsed = Number.parseInt(raw, 10);
          if (Number.isNaN(parsed)) {
            return;
          }

          onPatch('shopProductsPerPage', parsed);
        }}
        onBlur={() =>
          onPatch(
            'shopProductsPerPage',
            normalizeShopProductsPerPage(form.shopProductsPerPage),
          )
        }
      />
      <p className='mt-1 text-sm text-slate-500'>
        {t('ui.ec.shopProductsPerPageHint')}
      </p>
      <AdminFieldError message={fieldErrors.shopProductsPerPage} />
    </div>
  );
}
