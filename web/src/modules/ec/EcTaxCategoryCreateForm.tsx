import {
  AdminButton,
  AdminFieldError,
  AdminInput,
  AdminLabel,
} from '@/components/admin/ui';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import type { Dispatch, SetStateAction } from 'react';

/** 税区分追加フォーム */
export function EcTaxCategoryCreateForm({
  name,
  ratePercent,
  busy,
  fieldErrors,
  setName,
  setRatePercent,
  setBanner,
  setFieldErrors,
  onSubmit,
  t,
}: {
  name: string;
  ratePercent: string;
  busy: boolean;
  fieldErrors: Record<string, string>;
  setName: (value: string) => void;
  setRatePercent: (value: string) => void;
  setBanner: (value: string | null) => void;
  setFieldErrors: Dispatch<SetStateAction<Record<string, string>>>;
  onSubmit: (e: React.SubmitEvent) => void;
  t: (key: string) => string;
}) {
  return (
    <form
      onSubmit={onSubmit}
      className='space-y-3 border-t border-zinc-100 pt-4'
    >
      <div>
        <AdminLabel htmlFor='ec-tax-name'>
          {t('ui.ec.taxCategoryName')}
        </AdminLabel>
        <AdminInput
          id='ec-tax-name'
          value={name}
          placeholder={t('ui.ec.taxCategoryNamePlaceholder')}
          onChange={(e) => {
            setName(e.target.value);
            clearFormFieldError(setFieldErrors, setBanner, 'name');
          }}
          disabled={busy}
          required
        />
        <AdminFieldError message={fieldErrors.name} />
      </div>
      <div>
        <AdminLabel htmlFor='ec-tax-rate'>
          {t('ui.ec.taxCategoryRate')}
        </AdminLabel>
        <AdminInput
          id='ec-tax-rate'
          type='number'
          min={0}
          max={100}
          step='0.01'
          value={ratePercent}
          placeholder={t('ui.ec.taxCategoryRatePlaceholder')}
          onChange={(e) => {
            setRatePercent(e.target.value);
            clearFormFieldError(setFieldErrors, setBanner, 'ratePercent');
          }}
          disabled={busy}
          required
        />
        <AdminFieldError message={fieldErrors.ratePercent} />
      </div>
      <AdminButton type='submit' disabled={busy} className='w-full sm:w-auto'>
        {t('ui.ec.taxCategoryAdd')}
      </AdminButton>
    </form>
  );
}
