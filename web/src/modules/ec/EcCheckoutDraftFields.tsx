import type {
  PublicEcCheckoutDraft,
  PublicEcShippingZone,
} from '@/lib/ecCheckout';
import { EcCheckoutBuyerNoteField } from '@/modules/ec/EcCheckoutBuyerNoteField';
import { EcCheckoutContactFields } from '@/modules/ec/EcCheckoutContactFields';
import { EcCheckoutShippingFields } from '@/modules/ec/EcCheckoutShippingFields';

/**
 * チェックアウト下書きの入力欄
 *
 * @param draft                  下書き
 * @param shippingZones          ゾーン一覧（空ならゾーン選択なし）
 * @param requiresShipping       送付先入力が必要か
 * @param postalLookupAvailable  郵便番号検索 UI を出すか
 * @param defaultCountryCode     設定の既定国コード
 * @param shippingCountryOptions 国コードと、言語ごとの国名
 * @param disabled               送信中など
 * @param fieldErrors            項目エラー
 * @param onDraftChange          下書き変更
 * @param onZoneChange           ゾーン変更（送料再計算用）
 * @param onClearFieldError      該当項目のエラー消去
 */
export function EcCheckoutDraftFields({
  draft,
  shippingZones,
  requiresShipping,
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
  requiresShipping: boolean;
  postalLookupAvailable: boolean;
  defaultCountryCode: string;
  shippingCountryOptions: Record<string, Record<string, string>>;
  disabled: boolean;
  fieldErrors: Record<string, string>;
  onDraftChange: (next: PublicEcCheckoutDraft) => void;
  onZoneChange: (zoneId: number | null) => void;
  onClearFieldError: (key: string) => void;
}) {
  return (
    <div className='space-y-4'>
      <EcCheckoutContactFields
        draft={draft}
        disabled={disabled}
        fieldErrors={fieldErrors}
        onDraftChange={onDraftChange}
        onClearFieldError={onClearFieldError}
      />
      {requiresShipping ? (
        <EcCheckoutShippingFields
          draft={draft}
          shippingZones={shippingZones}
          postalLookupAvailable={postalLookupAvailable}
          defaultCountryCode={defaultCountryCode}
          shippingCountryOptions={shippingCountryOptions}
          disabled={disabled}
          fieldErrors={fieldErrors}
          onDraftChange={onDraftChange}
          onZoneChange={onZoneChange}
          onClearFieldError={onClearFieldError}
        />
      ) : null}
      <EcCheckoutBuyerNoteField
        draft={draft}
        disabled={disabled}
        fieldErrors={fieldErrors}
        onDraftChange={onDraftChange}
        onClearFieldError={onClearFieldError}
      />
    </div>
  );
}
