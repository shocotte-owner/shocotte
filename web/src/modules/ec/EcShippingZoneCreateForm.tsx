import {
  AdminButton,
  AdminFieldError,
  AdminInput,
  AdminLabel,
} from '@/components/admin/ui';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import type { Dispatch, SetStateAction } from 'react';

/** 配送ゾーン追加フォーム */
export function EcShippingZoneCreateForm({
  name,
  amount,
  busy,
  fieldErrors,
  setName,
  setAmount,
  setBanner,
  setFieldErrors,
  onSubmit,
  t,
}: {
  name: string;
  amount: string;
  busy: boolean;
  fieldErrors: Record<string, string>;
  setName: (value: string) => void;
  setAmount: (value: string) => void;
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
        <AdminLabel htmlFor='ec-zone-name'>
          {t('ui.ec.shippingZoneName')}
        </AdminLabel>
        <AdminInput
          id='ec-zone-name'
          value={name}
          placeholder={t('ui.ec.shippingZoneNamePlaceholder')}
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
        <AdminLabel htmlFor='ec-zone-amount'>
          {t('ui.ec.shippingZoneAmount')}
        </AdminLabel>
        <AdminInput
          id='ec-zone-amount'
          type='number'
          min={0}
          value={amount}
          placeholder={t('ui.ec.shippingZoneAmountPlaceholder')}
          onChange={(e) => {
            setAmount(e.target.value);
            clearFormFieldError(setFieldErrors, setBanner, 'amount');
          }}
          disabled={busy}
          required
        />
        <AdminFieldError message={fieldErrors.amount} />
      </div>
      <AdminButton type='submit' disabled={busy} className='w-full sm:w-auto'>
        {t('ui.ec.shippingZoneAdd')}
      </AdminButton>
    </form>
  );
}
