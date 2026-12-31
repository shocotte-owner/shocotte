import { AdminFieldError, AdminInput, AdminLabel } from '@/components/admin/ui';
import type { EcSettings } from '@/modules/ec/types';

/** 一律送料の金額フィールド */
export function EcSettingsFlatShippingFields({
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
    <>
      <div>
        <AdminLabel htmlFor='ec-shipping-flat'>
          {t('ui.ec.shippingFlatAmount')}
        </AdminLabel>
        <AdminInput
          id='ec-shipping-flat'
          type='number'
          min={0}
          value={String(form.shippingFlatAmount)}
          onChange={(e) =>
            onPatch('shippingFlatAmount', Number(e.target.value) || 0)
          }
          disabled={disabled}
        />
        <AdminFieldError message={fieldErrors.shippingFlatAmount} />
      </div>
      <div>
        <AdminLabel htmlFor='ec-shipping-free-over'>
          {t('ui.ec.shippingFreeOverAmount')}
        </AdminLabel>
        <AdminInput
          id='ec-shipping-free-over'
          type='number'
          min={0}
          value={
            form.shippingFreeOverAmount === null
              ? ''
              : String(form.shippingFreeOverAmount)
          }
          onChange={(e) => {
            const raw = e.target.value.trim();
            onPatch(
              'shippingFreeOverAmount',
              raw === '' ? null : Number(raw) || 0,
            );
          }}
          disabled={disabled}
        />
        <AdminFieldError message={fieldErrors.shippingFreeOverAmount} />
      </div>
    </>
  );
}
