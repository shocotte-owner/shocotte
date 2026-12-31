import { usePublicI18n } from '@/hooks/usePublicI18n';
import type {
  PublicEcCheckoutDraft,
  PublicEcShippingZone,
} from '@/lib/ecCheckout';
import { EcCheckoutFieldError } from '@/modules/ec/EcCheckoutFieldError';
import { EcCheckoutShippingAddressFields } from '@/modules/ec/EcCheckoutShippingAddressFields';

/**
 * チェックアウト送付先・ゾーンフィールド
 *
 * @param draft                  下書き
 * @param shippingZones          ゾーン一覧
 * @param postalLookupAvailable  郵便番号検索 UI を出すか
 * @param defaultCountryCode     設定の既定国コード
 * @param shippingCountryOptions 国コードと、言語ごとの国名
 * @param disabled               送信中など
 * @param fieldErrors            項目エラー
 * @param onDraftChange          下書き変更
 * @param onZoneChange           ゾーン変更
 * @param onClearFieldError      該当項目のエラー消去
 */
export function EcCheckoutShippingFields({
  draft,
  shippingZones,
  postalLookupAvailable,
  defaultCountryCode,
  shippingCountryOptions,
  disabled,
  fieldErrors,
  onDraftChange,
  onZoneChange,
  onClearFieldError,
}: {
  draft: PublicEcCheckoutDraft;
  shippingZones: PublicEcShippingZone[];
  postalLookupAvailable: boolean;
  defaultCountryCode: string;
  shippingCountryOptions: Record<string, Record<string, string>>;
  disabled: boolean;
  fieldErrors: Record<string, string>;
  onDraftChange: (next: PublicEcCheckoutDraft) => void;
  onZoneChange: (zoneId: number | null) => void;
  onClearFieldError: (key: string) => void;
}) {
  const { t } = usePublicI18n();

  return (
    <>
      <EcCheckoutShippingAddressFields
        draft={draft}
        postalLookupAvailable={postalLookupAvailable}
        defaultCountryCode={defaultCountryCode}
        shippingCountryOptions={shippingCountryOptions}
        disabled={disabled}
        fieldErrors={fieldErrors}
        onDraftChange={(shipping) => {
          onDraftChange({
            ...draft,
            shippingPostalCode: shipping.shippingPostalCode,
            shippingAddressLine1: shipping.shippingAddressLine1,
            shippingCountry: shipping.shippingCountry,
          });
        }}
        onClearFieldError={onClearFieldError}
      />
      {shippingZones.length > 0 ? (
        <label className='block text-sm'>
          <span className='mb-1 block text-muted'>
            {t('ui.ec.checkoutShippingZone')}
          </span>
          <select
            disabled={disabled}
            value={draft.shippingZoneId ?? ''}
            onChange={(e) => {
              const raw = e.target.value;
              const zoneId = raw === '' ? null : Number.parseInt(raw, 10);
              onClearFieldError('shippingZoneId');
              onZoneChange(
                zoneId !== null && Number.isFinite(zoneId) ? zoneId : null,
              );
            }}
            className='w-full rounded border border-border bg-background px-3 py-2'
          >
            <option value=''>
              {t('ui.ec.checkoutShippingZonePlaceholder')}
            </option>
            {shippingZones.map((zone) => (
              <option key={zone.id} value={zone.id}>
                {zone.name}
              </option>
            ))}
          </select>
          <EcCheckoutFieldError message={fieldErrors.shippingZoneId} />
        </label>
      ) : null}
    </>
  );
}
