import type { EcSettings } from '@/modules/ec/types';

/** ゲスト購入・カード決済の可否（locale 非依存） */
export function EcSettingsToggleFields({
  form,
  disabled,
  onPatch,
  t,
}: {
  form: EcSettings;
  disabled: boolean;
  onPatch: <K extends keyof EcSettings>(key: K, value: EcSettings[K]) => void;
  t: (key: string) => string;
}) {
  return (
    <>
      <label
        className={`flex items-center gap-2 text-sm text-zinc-800 ${
          disabled ? 'opacity-50' : ''
        }`}
      >
        <input
          type='checkbox'
          checked={form.guestCheckoutEnabled}
          onChange={(e) => onPatch('guestCheckoutEnabled', e.target.checked)}
          disabled={disabled}
        />
        {t('ui.ec.guestCheckout')}
      </label>
      <label className='flex items-center gap-2 text-sm text-zinc-800 opacity-50'>
        <input type='checkbox' checked={form.cardPaymentEnabled} disabled />
        {t('ui.ec.cardPayment')}
      </label>
      <label
        className={`flex items-center gap-2 text-sm text-zinc-800 ${
          disabled ? 'opacity-50' : ''
        }`}
      >
        <input
          type='checkbox'
          checked={form.memberShippingProfileLinkEnabled}
          onChange={(e) =>
            onPatch('memberShippingProfileLinkEnabled', e.target.checked)
          }
          disabled={disabled}
        />
        {t('ui.ec.memberShippingProfileLink')}
      </label>
    </>
  );
}
