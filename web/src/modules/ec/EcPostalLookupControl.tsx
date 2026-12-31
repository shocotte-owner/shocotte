import { usePublicI18n } from '@/hooks/usePublicI18n';
import { ApiClientError } from '@/lib/apiClientError';
import { fetchBrowserEcPostalLookup } from '@/lib/browserClient/ecPostalLookup';
import type { PublicEcPostalAddress } from '@/lib/ecPostalLookup';
import { EcPostalLookupCandidates } from '@/modules/ec/EcPostalLookupCandidates';
import { EcPostalLookupInput } from '@/modules/ec/EcPostalLookupInput';
import { useState } from 'react';

/**
 * 実効国が郵便番号検索の対象か（入力国、空なら設定の既定国が JP）
 *
 * @param shippingCountry    フォームの国コード
 * @param defaultCountryCode 設定の既定国コード
 */
export function isJapanPostalLookupCountry(
  shippingCountry: string | null,
  defaultCountryCode: string,
): boolean {
  const entered = (shippingCountry ?? '').trim().toUpperCase();
  const effective =
    entered !== '' ? entered : defaultCountryCode.trim().toUpperCase();
  return effective === 'JP';
}

/**
 * 郵便番号入力＋検索アイコン（右端）と候補一覧
 *
 * @param postalCode             入力中の郵便番号
 * @param shippingCountry        国コード
 * @param defaultCountryCode     設定の既定国コード
 * @param postalLookupAvailable  資格情報が有効か
 * @param disabled               フォーム送信中など
 * @param onPostalCodeChange     郵便番号変更
 * @param onSelect               候補選択時
 */
export function EcPostalLookupControl({
  postalCode,
  shippingCountry,
  defaultCountryCode,
  postalLookupAvailable,
  disabled,
  onPostalCodeChange,
  onSelect,
}: {
  postalCode: string;
  shippingCountry: string | null;
  defaultCountryCode: string;
  postalLookupAvailable: boolean;
  disabled: boolean;
  onPostalCodeChange: (value: string) => void;
  onSelect: (address: PublicEcPostalAddress) => void;
}) {
  const { t } = usePublicI18n();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<PublicEcPostalAddress[]>([]);

  const showLookup =
    postalLookupAvailable &&
    isJapanPostalLookupCountry(shippingCountry, defaultCountryCode);

  /**
   * 検索を実行する
   */
  async function runLookup(): Promise<void> {
    if (!showLookup || postalCode.trim() === '') {
      return;
    }
    setPending(true);
    setError(null);
    setCandidates([]);
    try {
      const result = await fetchBrowserEcPostalLookup(
        postalCode,
        shippingCountry,
      );
      setCandidates(result.addresses);
      if (result.addresses.length === 0) {
        setError(t('ui.ec.postalLookupEmpty'));
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(
          err.fieldErrors.postalCode ??
            err.fieldErrors.shippingCountry ??
            err.message,
        );
      } else {
        setError(t('ui.ec.postalLookupFailed'));
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <div className='space-y-2'>
      <EcPostalLookupInput
        postalCode={postalCode}
        disabled={disabled}
        pending={pending}
        showLookup={showLookup}
        lookupLabel={t('ui.ec.postalLookup')}
        lookupPendingLabel={t('ui.ec.postalLookupSearching')}
        onPostalCodeChange={onPostalCodeChange}
        onLookup={() => {
          void runLookup();
        }}
      />
      {error ? <p className='text-sm text-red-600'>{error}</p> : null}
      <EcPostalLookupCandidates
        candidates={candidates}
        disabled={disabled}
        pending={pending}
        onSelect={(address) => {
          onSelect(address);
          setCandidates([]);
          setError(null);
        }}
      />
    </div>
  );
}
