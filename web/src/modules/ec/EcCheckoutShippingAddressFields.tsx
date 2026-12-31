import { usePublicI18n } from '@/hooks/usePublicI18n';
import type { EcShippingAddressFormValues } from '@/lib/ecMemberShippingProfile';
import { EcCheckoutFieldError } from '@/modules/ec/EcCheckoutFieldError';

import { EcCheckoutShippingLocalityFields } from './EcCheckoutShippingLocalityFields';

/**
 * 送付先（住所＋郵便番号・国）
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
export function EcCheckoutShippingAddressFields({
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
  const { t } = usePublicI18n();

  return (
    <>
      <EcCheckoutShippingLocalityFields
        draft={draft}
        postalLookupAvailable={postalLookupAvailable}
        defaultCountryCode={defaultCountryCode}
        shippingCountryOptions={shippingCountryOptions}
        disabled={disabled}
        fieldErrors={fieldErrors}
        onDraftChange={onDraftChange}
        onClearFieldError={onClearFieldError}
      />
      <label className='block text-sm'>
        <span className='mb-1 block text-muted'>
          {t('ui.ec.checkoutShippingAddress1')}
        </span>
        <input
          type='text'
          disabled={disabled}
          value={draft.shippingAddressLine1 ?? ''}
          onChange={(e) => {
            onClearFieldError('shippingAddressLine1');
            onDraftChange({
              ...draft,
              shippingAddressLine1:
                e.target.value === '' ? null : e.target.value,
            });
          }}
          className='w-full rounded border border-border bg-background px-3 py-2'
          autoComplete='shipping street-address'
        />
        <EcCheckoutFieldError message={fieldErrors.shippingAddressLine1} />
      </label>
    </>
  );
}
