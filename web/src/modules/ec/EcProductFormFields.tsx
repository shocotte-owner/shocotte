import {
  AdminFieldError,
  AdminInput,
  AdminLabel,
  AdminSelect,
  AdminTextarea,
} from '@/components/admin/ui';
import { useLocaleIndependentFieldsDisabled } from '@/hooks/useLocaleIndependentFieldsDisabled';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { EcProductDiscountFields } from '@/modules/ec/EcProductDiscountFields';
import { EcProductFulfillmentFields } from '@/modules/ec/EcProductFulfillmentFields';
import { EcProductMediaField } from '@/modules/ec/EcProductMediaField';
import { EcProductPriceStockFields } from '@/modules/ec/EcProductPriceStockFields';
import type { EcProductFormState, EcTaxCategory } from '@/modules/ec/types';
import type { Dispatch, SetStateAction } from 'react';

export type { EcProductFormState } from '@/modules/ec/types';

/** slug・名称・説明 */
export function EcProductIdentityFields({
  form,
  editLocale,
  saving,
  fieldErrors,
  setForm,
  clearFieldError,
  t,
}: {
  form: EcProductFormState;
  editLocale: string;
  saving: boolean;
  fieldErrors: Record<string, string>;
  setForm: Dispatch<SetStateAction<EcProductFormState>>;
  clearFieldError: (key: string) => void;
  t: AdminTranslateFn;
}) {
  const independentDisabled = useLocaleIndependentFieldsDisabled(saving);

  return (
    <>
      <div>
        <AdminLabel htmlFor='ec-product-slug'>{t('ui.common.slug')}</AdminLabel>
        <AdminInput
          id='ec-product-slug'
          value={form.slug}
          onChange={(e) => {
            setForm((prev) => ({ ...prev, slug: e.target.value }));
            clearFieldError('slug');
          }}
          disabled={independentDisabled}
          required
          className='mt-2'
          error={fieldErrors.slug}
        />
        <AdminFieldError message={fieldErrors.slug} />
      </div>
      <div>
        <AdminLabel htmlFor='ec-product-name'>
          {t('ui.ec.productName')}
        </AdminLabel>
        <AdminInput
          id='ec-product-name'
          value={form.nameMap[editLocale] ?? ''}
          onChange={(e) => {
            const value = e.target.value;
            setForm((prev) => ({
              ...prev,
              nameMap: { ...prev.nameMap, [editLocale]: value },
            }));
            clearFieldError('name');
          }}
          disabled={saving}
          required
          className='mt-2'
          error={fieldErrors.name}
        />
        <AdminFieldError message={fieldErrors.name} />
      </div>
      <div>
        <AdminLabel htmlFor='ec-product-description'>
          {t('ui.ec.productDescription')}
        </AdminLabel>
        <AdminTextarea
          id='ec-product-description'
          value={form.descriptionMap[editLocale] ?? ''}
          onChange={(e) => {
            const value = e.target.value;
            setForm((prev) => ({
              ...prev,
              descriptionMap: {
                ...prev.descriptionMap,
                [editLocale]: value,
              },
            }));
            clearFieldError('description');
          }}
          disabled={saving}
          rows={4}
          className='mt-2'
          error={fieldErrors.description}
        />
        <AdminFieldError message={fieldErrors.description} />
      </div>
    </>
  );
}

/** 価格・在庫・公開・税区分 */
export function EcProductCommerceFields({
  form,
  editLocale,
  taxCategories,
  priceTaxMode,
  saving,
  fieldErrors,
  setForm,
  clearFieldError,
  onOpenPicker,
  previewAlt,
  t,
}: {
  form: EcProductFormState;
  editLocale: string;
  taxCategories: EcTaxCategory[];
  priceTaxMode: 'inclusive' | 'exclusive';
  saving: boolean;
  fieldErrors: Record<string, string>;
  setForm: Dispatch<SetStateAction<EcProductFormState>>;
  clearFieldError: (key: string) => void;
  onOpenPicker: () => void;
  previewAlt: string;
  t: AdminTranslateFn;
}) {
  const independentDisabled = useLocaleIndependentFieldsDisabled(saving);

  return (
    <>
      <EcProductPriceStockFields
        form={form}
        priceTaxMode={priceTaxMode}
        disabled={independentDisabled}
        fieldErrors={fieldErrors}
        setForm={setForm}
        clearFieldError={clearFieldError}
        t={t}
      />
      <EcProductDiscountFields
        form={form}
        disabled={independentDisabled}
        localeDisabled={saving}
        editLocale={editLocale}
        fieldErrors={fieldErrors}
        setForm={setForm}
        clearFieldError={clearFieldError}
        t={t}
      />
      <EcProductFulfillmentFields
        form={form}
        editLocale={editLocale}
        saving={saving}
        independentDisabled={independentDisabled}
        fieldErrors={fieldErrors}
        setForm={setForm}
        clearFieldError={clearFieldError}
        t={t}
      />
      <EcProductPublishedField
        form={form}
        disabled={independentDisabled}
        setForm={setForm}
        clearFieldError={clearFieldError}
        t={t}
      />
      <EcProductTaxCategoryField
        form={form}
        taxCategories={taxCategories}
        disabled={independentDisabled}
        fieldErrors={fieldErrors}
        setForm={setForm}
        clearFieldError={clearFieldError}
        t={t}
      />
      <EcProductMediaField
        form={form}
        disabled={independentDisabled}
        fieldErrors={fieldErrors}
        setForm={setForm}
        clearFieldError={clearFieldError}
        onOpenPicker={onOpenPicker}
        previewAlt={previewAlt}
        t={t}
      />
    </>
  );
}

/** 税区分 */
function EcProductTaxCategoryField({
  form,
  taxCategories,
  disabled,
  fieldErrors,
  setForm,
  clearFieldError,
  t,
}: {
  form: EcProductFormState;
  taxCategories: EcTaxCategory[];
  disabled: boolean;
  fieldErrors: Record<string, string>;
  setForm: Dispatch<SetStateAction<EcProductFormState>>;
  clearFieldError: (key: string) => void;
  t: AdminTranslateFn;
}) {
  return (
    <div>
      <AdminLabel htmlFor='ec-product-tax'>
        {t('ui.ec.productTaxCategory')}
      </AdminLabel>
      <AdminSelect
        id='ec-product-tax'
        value={form.taxCategoryId}
        onChange={(e) => {
          setForm((prev) => ({ ...prev, taxCategoryId: e.target.value }));
          clearFieldError('taxCategoryId');
        }}
        disabled={disabled}
        className='mt-2'
        error={fieldErrors.taxCategoryId}
      >
        <option value=''>{t('ui.common.none')}</option>
        {taxCategories.map((tax) => (
          <option key={tax.id} value={tax.id}>
            {tax.name} ({tax.ratePercent}%)
          </option>
        ))}
      </AdminSelect>
      <AdminFieldError message={fieldErrors.taxCategoryId} />
    </div>
  );
}

/** 公開チェック */
function EcProductPublishedField({
  form,
  disabled,
  setForm,
  clearFieldError,
  t,
}: {
  form: EcProductFormState;
  disabled: boolean;
  setForm: Dispatch<SetStateAction<EcProductFormState>>;
  clearFieldError: (key: string) => void;
  t: AdminTranslateFn;
}) {
  return (
    <label
      className={`flex items-center gap-2 text-sm text-zinc-800 ${
        disabled ? 'opacity-50' : ''
      }`}
    >
      <input
        type='checkbox'
        checked={form.isPublished}
        onChange={(e) => {
          setForm((prev) => ({ ...prev, isPublished: e.target.checked }));
          clearFieldError('isPublished');
        }}
        disabled={disabled}
      />
      {t('ui.ec.productIsPublished')}
    </label>
  );
}
