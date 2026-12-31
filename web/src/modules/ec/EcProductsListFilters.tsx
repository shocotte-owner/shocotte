import { AdminListSearchInput } from '@/components/admin/AdminListSearchInput';
import { AdminLabel, AdminSelect } from '@/components/admin/ui';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';

/** 商品一覧の検索・公開状態・並び順 */
export function EcProductsListFilters({
  q,
  published,
  sort,
  onChange,
  t,
  disabled = false,
}: {
  q: string;
  published: string;
  sort: string;
  onChange: (next: { q: string; published: string; sort: string }) => void;
  t: AdminTranslateFn;
  disabled?: boolean;
}) {
  return (
    <div className='mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_12rem_12rem] lg:items-end'>
      <div>
        <AdminLabel htmlFor='ec-product-list-q'>
          {t('ui.lists.filterSearch')}
        </AdminLabel>
        <AdminListSearchInput
          id='ec-product-list-q'
          value={q}
          onValueChange={(nextQ) => onChange({ q: nextQ, published, sort })}
          placeholder={t('ui.ec.productsSearchPlaceholder')}
          className='mt-1'
          disabled={disabled}
        />
      </div>
      <div>
        <AdminLabel htmlFor='ec-product-list-published'>
          {t('ui.lists.filterStatus')}
        </AdminLabel>
        <AdminSelect
          id='ec-product-list-published'
          value={published}
          onChange={(e) => onChange({ q, published: e.target.value, sort })}
          className='mt-1'
          disabled={disabled}
        >
          <option value=''>{t('ui.lists.filterStatusAll')}</option>
          <option value='published'>{t('ui.ec.productPublished')}</option>
          <option value='draft'>{t('ui.ec.productDraft')}</option>
        </AdminSelect>
      </div>
      <div>
        <AdminLabel htmlFor='ec-product-list-sort'>
          {t('ui.lists.filterSort')}
        </AdminLabel>
        <AdminSelect
          id='ec-product-list-sort'
          value={sort}
          onChange={(e) => onChange({ q, published, sort: e.target.value })}
          className='mt-1'
          disabled={disabled}
        >
          <option value='display'>{t('ui.ec.productOrderSort')}</option>
          <option value='newest'>{t('ui.lists.sortNewest')}</option>
          <option value='oldest'>{t('ui.lists.sortOldest')}</option>
        </AdminSelect>
      </div>
    </div>
  );
}
