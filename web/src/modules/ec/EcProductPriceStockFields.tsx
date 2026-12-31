import { AdminFieldError, AdminInput, AdminLabel } from '@/components/admin/ui';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { EcAdminHelpTip } from '@/modules/ec/EcAdminHelpTip';
import type { EcProductFormState } from '@/modules/ec/types';
import type { Dispatch, SetStateAction } from 'react';

/** 価格・在庫フィールドの共通入力 */
interface EcProductPriceStockFieldProps {
  form: EcProductFormState;
  disabled: boolean;
  fieldErrors: Record<string, string>;
  setForm: Dispatch<SetStateAction<EcProductFormState>>;
  clearFieldError: (key: string) => void;
  t: AdminTranslateFn;
}

/**
 * 税込／税抜の価格入力
 *
 * @param props 共通入力と税区分
 */
function EcProductPriceField({
  form,
  priceTaxMode,
  disabled,
  fieldErrors,
  setForm,
  clearFieldError,
  t,
}: EcProductPriceStockFieldProps & {
  priceTaxMode: 'inclusive' | 'exclusive';
}) {
  const taxModeLabel =
    priceTaxMode === 'exclusive'
      ? t('ui.ec.priceTaxExclusive')
      : t('ui.ec.priceTaxInclusive');

  return (
    <div>
      <div className='flex items-center gap-1.5'>
        <AdminLabel htmlFor='ec-product-price'>
          {t('ui.ec.productPriceWithTaxMode', { taxMode: taxModeLabel })}
        </AdminLabel>
        <EcAdminHelpTip text={t('ui.ec.productPriceHint')} />
      </div>
      <AdminInput
        id='ec-product-price'
        type='number'
        min={0}
        step={1}
        value={form.price}
        onChange={(e) => {
          setForm((prev) => ({ ...prev, price: e.target.value }));
          clearFieldError('price');
        }}
        disabled={disabled}
        required
        className='mt-2'
        error={fieldErrors.price}
      />
      <AdminFieldError message={fieldErrors.price} />
    </div>
  );
}

/**
 * 在庫数と無制限チェック
 *
 * @param props 共通入力
 */
function EcProductStockField({
  form,
  disabled,
  fieldErrors,
  setForm,
  clearFieldError,
  t,
}: EcProductPriceStockFieldProps) {
  return (
    <div>
      <AdminLabel htmlFor='ec-product-stock'>
        {t('ui.ec.productStock')}
      </AdminLabel>
      <AdminInput
        id='ec-product-stock'
        type='number'
        min={0}
        step={1}
        value={form.stockQuantity}
        onChange={(e) => {
          setForm((prev) => ({ ...prev, stockQuantity: e.target.value }));
          clearFieldError('stockQuantity');
        }}
        disabled={disabled || form.stockUnlimited}
        required={!form.stockUnlimited}
        className='mt-2'
        error={fieldErrors.stockQuantity}
      />
      <AdminFieldError message={fieldErrors.stockQuantity} />
      <label
        className={`mt-3 flex items-center gap-2 text-sm text-zinc-800 ${
          disabled ? 'opacity-50' : ''
        }`}
      >
        <input
          type='checkbox'
          checked={form.stockUnlimited}
          onChange={(e) => {
            setForm((prev) => ({
              ...prev,
              stockUnlimited: e.target.checked,
            }));
            clearFieldError('stockUnlimited');
          }}
          disabled={disabled}
        />
        {t('ui.ec.stockUnlimited')}
      </label>
      <p className='mt-1 text-sm text-slate-500'>
        {t('ui.ec.stockUnlimitedHint')}
      </p>
    </div>
  );
}

/**
 * 1 回の購入上限
 *
 * @param props 共通入力
 */
function EcProductMaxPurchaseField({
  form,
  disabled,
  fieldErrors,
  setForm,
  clearFieldError,
  t,
}: EcProductPriceStockFieldProps) {
  return (
    <div>
      <AdminLabel htmlFor='ec-product-max-purchase'>
        {t('ui.ec.productMaxPurchaseQuantity')}
      </AdminLabel>
      <p className='mt-1 text-sm text-slate-500'>
        {t('ui.ec.productMaxPurchaseQuantityHint')}
      </p>
      <AdminInput
        id='ec-product-max-purchase'
        type='number'
        min={1}
        step={1}
        value={form.maxPurchaseQuantity}
        onChange={(e) => {
          setForm((prev) => ({
            ...prev,
            maxPurchaseQuantity: e.target.value,
          }));
          clearFieldError('maxPurchaseQuantity');
        }}
        disabled={disabled}
        className='mt-2'
        error={fieldErrors.maxPurchaseQuantity}
      />
      <AdminFieldError message={fieldErrors.maxPurchaseQuantity} />
    </div>
  );
}

/** 価格・在庫 */
export function EcProductPriceStockFields({
  form,
  priceTaxMode,
  disabled,
  fieldErrors,
  setForm,
  clearFieldError,
  t,
}: EcProductPriceStockFieldProps & {
  priceTaxMode: 'inclusive' | 'exclusive';
}) {
  return (
    <div className='grid gap-4 sm:grid-cols-2'>
      <EcProductPriceField
        form={form}
        priceTaxMode={priceTaxMode}
        disabled={disabled}
        fieldErrors={fieldErrors}
        setForm={setForm}
        clearFieldError={clearFieldError}
        t={t}
      />
      <EcProductStockField
        form={form}
        disabled={disabled}
        fieldErrors={fieldErrors}
        setForm={setForm}
        clearFieldError={clearFieldError}
        t={t}
      />
      <EcProductMaxPurchaseField
        form={form}
        disabled={disabled}
        fieldErrors={fieldErrors}
        setForm={setForm}
        clearFieldError={clearFieldError}
        t={t}
      />
    </div>
  );
}
