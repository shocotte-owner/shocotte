import { usePublicI18n } from '@/hooks/usePublicI18n';
import type { EcShippingAddressFormValues } from '@/lib/ecMemberShippingProfile';
import { countryOptionLabel } from '@/lib/ecShippingCountryLabel';
import { EcCheckoutFieldError } from '@/modules/ec/EcCheckoutFieldError';
import { EcPostalLookupControl } from '@/modules/ec/EcPostalLookupControl';

/**
 * 送付先の郵便番号・国（任意）
 *
 * @param draft                  フォーム値
 * @param postalLookupAvailable  郵便番号検索 UI を出すか
 * @param defaultCountryCode     設定の既定国コード
 * @param shippingCountryOptions 国コードと、言語ごとの国名
 * @param disabled               送信中など
 * @param fieldErrors            項目エラー
 * @param onDraftChange          値変更
 * @param onClearFieldError      該当項目のエラー消去
 */
export function EcCheckoutShippingLocalityFields({
  draft,
  postalLookupAvailable,
  defaultCountryCode,
  shippingCountryOptions,
  disabled,
  fieldErrors,
  onDraftChange,
  onClearFieldError,
}: {
  draft: EcShippingAddressFormValues;
  postalLookupAvailable: boolean;
  defaultCountryCode: string;
  shippingCountryOptions: Record<string, Record<string, string>>;
  disabled: boolean;
  fieldErrors: Record<string, string>;
  onDraftChange: (next: EcShippingAddressFormValues) => void;
  onClearFieldError: (key: string) => void;
}) {
  const { t, locale } = usePublicI18n();
  const selected = (draft.shippingCountry ?? '').toUpperCase();
  const listed = Object.prototype.hasOwnProperty.call(
    shippingCountryOptions,
    selected,
  );
  const missing = selected !== '' && !listed;
  const value = selected === '' ? defaultCountryCode : selected;

  /**
   * 文字列フィールドを更新する
   *
   * @param key   キー
   * @param value 値
   */
  function patchString(
    key: keyof EcShippingAddressFormValues,
    value: string,
  ): void {
    onClearFieldError(key);
    onDraftChange({
      ...draft,
      [key]: value === '' ? null : value,
    });
  }

  return (
    <div className='space-y-4'>
      <label className='block text-sm'>
        <span className='mb-1 block text-muted'>
          {t('ui.ec.checkoutShippingCountry')}
        </span>
        <select
          disabled={disabled}
          value={value}
          onChange={(e) => {
            patchString('shippingCountry', e.target.value);
          }}
          className='w-full max-w-xs rounded border border-border bg-background px-3 py-2'
          autoComplete='shipping country'
        >
          {missing ? (
            <option value={selected}>
              {t('ui.ec.checkoutShippingCountryNotListed', { code: selected })}
            </option>
          ) : null}
          {Object.entries(shippingCountryOptions).map(([code, names]) => (
            <option key={code} value={code}>
              {countryOptionLabel(names, locale)}
            </option>
          ))}
        </select>
        <EcCheckoutFieldError message={fieldErrors.shippingCountry} />
      </label>
      <div className='block text-sm'>
        <span className='mb-1 block text-muted'>
          {t('ui.ec.checkoutShippingPostalCode')}
        </span>
        <div className='max-w-[11rem]'>
          <EcPostalLookupControl
            postalCode={draft.shippingPostalCode ?? ''}
            shippingCountry={draft.shippingCountry}
            defaultCountryCode={defaultCountryCode}
            postalLookupAvailable={postalLookupAvailable}
            disabled={disabled}
            onPostalCodeChange={(value) => {
              patchString('shippingPostalCode', value);
            }}
            onSelect={(address) => {
              onClearFieldError('shippingPostalCode');
              onClearFieldError('shippingAddressLine1');
              onDraftChange({
                ...draft,
                shippingPostalCode: address.postalCode,
                shippingAddressLine1: address.addressLine,
              });
            }}
          />
        </div>
        <EcCheckoutFieldError message={fieldErrors.shippingPostalCode} />
      </div>
    </div>
  );
}
