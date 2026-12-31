import {
  AdminFieldError,
  AdminInput,
  AdminLabel,
  AdminSelect,
} from '@/components/admin/ui';
import type { EcProductFormState } from '@/modules/ec/types';
import type { Dispatch, SetStateAction } from 'react';

/** 個別割引の入力欄共通 props */
type DiscountFieldProps = {
  form: EcProductFormState;
  disabled: boolean;
  localeDisabled: boolean;
  editLocale: string;
  fieldErrors: Record<string, string>;
  setForm: Dispatch<SetStateAction<EcProductFormState>>;
  clearFieldError: (key: string) => void;
  t: (key: string) => string;
};

/** 商品ごとの個別割引。未設定は空欄 */
export function EcProductDiscountFields(props: DiscountFieldProps) {
  return (
    <>
      <EcProductDiscountTypeField {...props} />
      <EcProductDiscountValueField {...props} />
      {props.form.discountType === '' ? null : (
        <EcProductDiscountLabelField {...props} />
      )}
      <EcProductDiscountLimitField {...props} />
    </>
  );
}

/** 割合か金額か */
function EcProductDiscountTypeField({
  form,
  disabled,
  fieldErrors,
  setForm,
  clearFieldError,
  t,
}: DiscountFieldProps) {
  return (
    <div>
      <AdminLabel htmlFor='ec-product-discount-type'>
        {t('ui.ec.productDiscountType')}
      </AdminLabel>
      <AdminSelect
        id='ec-product-discount-type'
        value={form.discountType}
        onChange={(e) => {
          const value = e.target.value;
          setForm((prev) => ({
            ...prev,
            discountType:
              value === 'percent' || value === 'amount' ? value : '',
            discountPercent: value === 'percent' ? prev.discountPercent : '',
            discountAmount: value === 'amount' ? prev.discountAmount : '',
          }));
          clearFieldError('discountType');
        }}
        disabled={disabled}
        className='mt-2'
        error={fieldErrors.discountType}
      >
        <option value=''>{t('ui.ec.campaignDiscountNone')}</option>
        <option value='percent'>{t('ui.ec.campaignDiscountPercent')}</option>
        <option value='amount'>{t('ui.ec.campaignDiscountAmount')}</option>
      </AdminSelect>
      <AdminFieldError message={fieldErrors.discountType} />
    </div>
  );
}

/** 選んだ側の割引値 */
function EcProductDiscountValueField({
  form,
  disabled,
  fieldErrors,
  setForm,
  clearFieldError,
  t,
}: DiscountFieldProps) {
  if (form.discountType === 'percent') {
    return (
      <div>
        <AdminLabel htmlFor='ec-product-discount-percent'>
          {t('ui.ec.productDiscountPercent')}
        </AdminLabel>
        <AdminInput
          id='ec-product-discount-percent'
          type='number'
          min={0.01}
          max={100}
          step={0.01}
          value={form.discountPercent}
          onChange={(e) => {
            setForm((prev) => ({ ...prev, discountPercent: e.target.value }));
            clearFieldError('discountPercent');
          }}
          disabled={disabled}
          className='mt-2'
          error={fieldErrors.discountPercent}
        />
        <AdminFieldError message={fieldErrors.discountPercent} />
      </div>
    );
  }

  if (form.discountType !== 'amount') {
    return null;
  }

  return (
    <div>
      <AdminLabel htmlFor='ec-product-discount-amount'>
        {t('ui.ec.productDiscountAmount')}
      </AdminLabel>
      <AdminInput
        id='ec-product-discount-amount'
        type='number'
        min={1}
        step={1}
        value={form.discountAmount}
        onChange={(e) => {
          setForm((prev) => ({ ...prev, discountAmount: e.target.value }));
          clearFieldError('discountAmount');
        }}
        disabled={disabled}
        className='mt-2'
        error={fieldErrors.discountAmount}
      />
      <AdminFieldError message={fieldErrors.discountAmount} />
    </div>
  );
}

/** 価格の先頭に出す表示名 */
function EcProductDiscountLabelField({
  form,
  localeDisabled,
  editLocale,
  fieldErrors,
  setForm,
  clearFieldError,
  t,
}: DiscountFieldProps) {
  return (
    <div>
      <AdminLabel htmlFor='ec-product-discount-label'>
        {t('ui.ec.productDiscountLabel')}
      </AdminLabel>
      <p className='mt-1 text-sm text-slate-500'>
        {t('ui.ec.productDiscountLabelHint')}
      </p>
      <AdminInput
        id='ec-product-discount-label'
        value={form.discountLabelMap[editLocale] ?? ''}
        maxLength={80}
        onChange={(e) => {
          const value = e.target.value;
          setForm((prev) => ({
            ...prev,
            discountLabelMap: { ...prev.discountLabelMap, [editLocale]: value },
          }));
          clearFieldError('discountLabel');
        }}
        disabled={localeDisabled}
        className='mt-2'
        error={fieldErrors.discountLabel}
      />
      <AdminFieldError message={fieldErrors.discountLabel} />
    </div>
  );
}

/** その商品だけの個数 */
function EcProductDiscountLimitField({
  form,
  disabled,
  fieldErrors,
  setForm,
  clearFieldError,
  t,
}: DiscountFieldProps) {
  return (
    <div>
      <AdminLabel htmlFor='ec-product-discount-limit'>
        {t('ui.ec.productDiscountQuantityLimit')}
      </AdminLabel>
      <p className='mt-1 text-sm text-slate-500'>
        {t('ui.ec.productDiscountQuantityLimitHint')}
      </p>
      <AdminInput
        id='ec-product-discount-limit'
        type='number'
        min={1}
        step={1}
        value={form.discountQuantityLimit}
        onChange={(e) => {
          setForm((prev) => ({
            ...prev,
            discountQuantityLimit: e.target.value,
          }));
          clearFieldError('discountQuantityLimit');
        }}
        disabled={disabled}
        className='mt-2'
        error={fieldErrors.discountQuantityLimit}
      />
      <AdminFieldError message={fieldErrors.discountQuantityLimit} />
    </div>
  );
}
