import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminFieldError } from '@/components/admin/ui';
import type { EcSettings } from '@/modules/ec/types';

/**
 * 購入者の国・地域で消費税を分ける設定と、国一覧との食い違いの警告
 *
 * 警告は保存済みの設定と国一覧から出す（ON の店だけ）
 */
export function EcSettingsBuyerCountryTaxField({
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
  const enabled = form.buyerCountryTaxEnabled;

  return (
    <div className='space-y-2'>
      <label
        className={`flex items-center gap-2 text-sm text-zinc-800 ${
          disabled ? 'opacity-50' : ''
        }`}
      >
        <input
          type='checkbox'
          checked={enabled}
          onChange={(e) => onPatch('buyerCountryTaxEnabled', e.target.checked)}
          disabled={disabled}
        />
        {t('ui.ec.buyerCountryTax')}
      </label>
      <p className='text-sm text-slate-500'>{t('ui.ec.buyerCountryTaxHelp')}</p>
      <AdminFieldError message={fieldErrors.buyerCountryTaxEnabled} />
      {enabled && !form.buyerCountryTaxDefaultCountryListed ? (
        <AdminAlertBanner
          tone='warning'
          message={t('ui.ec.buyerCountryTaxDefaultCountryNotListed')}
        />
      ) : null}
      {enabled &&
      form.buyerCountryTaxDefaultCountryListed &&
      !form.buyerCountryTaxHasOtherCountry ? (
        <AdminAlertBanner
          tone='warning'
          message={t('ui.ec.buyerCountryTaxNoOtherCountry')}
        />
      ) : null}
    </div>
  );
}
