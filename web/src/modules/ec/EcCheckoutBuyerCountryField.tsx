import { usePublicI18n } from '@/hooks/usePublicI18n';
import { countryOptionLabel } from '@/lib/ecShippingCountryLabel';
import { EcCheckoutFieldError } from '@/modules/ec/EcCheckoutFieldError';

/**
 * チェックアウトの購入者の国・地域（必須）と、消費税がかからない場合の補足
 *
 * @param buyerCountry       選んでいる国コード。未選択は null
 * @param defaultCountryCode 設定の既定国コード
 * @param countryOptions     国コードと、言語ごとの国名
 * @param disabled           送信中など
 * @param error              項目エラー
 * @param onCountryChange    国の変更（合計の再計算用）
 */
export function EcCheckoutBuyerCountryField({
  buyerCountry,
  defaultCountryCode,
  countryOptions,
  disabled,
  error,
  onCountryChange,
}: {
  buyerCountry: string | null;
  defaultCountryCode: string;
  countryOptions: Record<string, Record<string, string>>;
  disabled: boolean;
  error: string | undefined;
  onCountryChange: (code: string | null) => void;
}) {
  const { t, locale } = usePublicI18n();
  const selected = (buyerCountry ?? '').toUpperCase();
  const missing =
    selected !== '' &&
    !Object.prototype.hasOwnProperty.call(countryOptions, selected);
  const defaultNames = countryOptions[defaultCountryCode];
  const defaultName = defaultNames
    ? countryOptionLabel(defaultNames, locale)
    : defaultCountryCode;

  return (
    <label className='block text-sm'>
      <span className='mb-1 block text-muted'>
        {t('ui.ec.checkoutBuyerCountry')}
      </span>
      <select
        required
        disabled={disabled}
        value={selected}
        onChange={(e) => {
          onCountryChange(e.target.value === '' ? null : e.target.value);
        }}
        className='w-full max-w-xs rounded border border-border bg-background px-3 py-2'
        autoComplete='country'
      >
        <option value=''>{t('ui.ec.checkoutBuyerCountryPlaceholder')}</option>
        {missing ? (
          <option value={selected}>
            {t('ui.ec.checkoutShippingCountryNotListed', { code: selected })}
          </option>
        ) : null}
        {Object.entries(countryOptions).map(([code, names]) => (
          <option key={code} value={code}>
            {countryOptionLabel(names, locale)}
          </option>
        ))}
      </select>
      <span className='mt-1 block text-muted'>
        {t('ui.ec.checkoutBuyerCountryHelp', { country: defaultName })}
      </span>
      <EcCheckoutFieldError message={error} />
    </label>
  );
}
