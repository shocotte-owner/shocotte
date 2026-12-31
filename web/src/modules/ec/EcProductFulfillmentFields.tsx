import {
  AdminFieldError,
  AdminLabel,
  AdminSelect,
  AdminTextarea,
} from '@/components/admin/ui';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import type { EcProductFormState } from '@/modules/ec/types';
import type { Dispatch, SetStateAction } from 'react';

/** 提供区分とデジタル提供案内 */
export function EcProductFulfillmentFields({
  form,
  editLocale,
  saving,
  independentDisabled,
  fieldErrors,
  setForm,
  clearFieldError,
  t,
}: {
  form: EcProductFormState;
  editLocale: string;
  saving: boolean;
  independentDisabled: boolean;
  fieldErrors: Record<string, string>;
  setForm: Dispatch<SetStateAction<EcProductFormState>>;
  clearFieldError: (key: string) => void;
  t: AdminTranslateFn;
}) {
  return (
    <>
      <div>
        <AdminLabel htmlFor='ec-product-fulfillment'>
          {t('ui.ec.productFulfillmentType')}
        </AdminLabel>
        <AdminSelect
          id='ec-product-fulfillment'
          value={form.fulfillmentType}
          onChange={(e) => {
            const value = e.target.value === 'digital' ? 'digital' : 'physical';
            setForm((prev) => ({ ...prev, fulfillmentType: value }));
            clearFieldError('fulfillmentType');
          }}
          disabled={independentDisabled}
          className='mt-2'
          error={fieldErrors.fulfillmentType}
        >
          <option value='physical'>
            {t('ui.ec.productFulfillmentPhysical')}
          </option>
          <option value='digital'>
            {t('ui.ec.productFulfillmentDigital')}
          </option>
        </AdminSelect>
        <AdminFieldError message={fieldErrors.fulfillmentType} />
      </div>
      {form.fulfillmentType === 'digital' ? (
        <div>
          <AdminLabel htmlFor='ec-product-digital-access'>
            {t('ui.ec.productDigitalAccessHtml')}
          </AdminLabel>
          <AdminTextarea
            id='ec-product-digital-access'
            value={form.digitalAccessHtmlMap[editLocale] ?? ''}
            onChange={(e) => {
              const value = e.target.value;
              setForm((prev) => ({
                ...prev,
                digitalAccessHtmlMap: {
                  ...prev.digitalAccessHtmlMap,
                  [editLocale]: value,
                },
              }));
              clearFieldError('digitalAccessHtml');
            }}
            disabled={saving}
            rows={5}
            className='mt-2'
            error={fieldErrors.digitalAccessHtml}
          />
          <p className='mt-1 text-xs text-zinc-500'>
            {t('ui.ec.productDigitalAccessHtmlHelp')}
          </p>
          <AdminFieldError message={fieldErrors.digitalAccessHtml} />
        </div>
      ) : null}
    </>
  );
}
