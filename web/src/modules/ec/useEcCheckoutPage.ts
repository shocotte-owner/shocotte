import { ApiClientError } from '@/lib/apiClientError';
import { updateBrowserEcCheckout } from '@/lib/browserClient/ecCheckout';
import { placeBrowserEcOrder } from '@/lib/browserClient/ecOrder';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import { initialEcBuyerCountry } from '@/lib/ecBuyerCountryTax';
import type { PublicEcCheckout, PublicEcCheckoutDraft } from '@/lib/ecCheckout';
import { publicHref } from '@/lib/publicHref';
import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';

/**
 * チェックアウトのゾーン更新・注文確定
 *
 * @param initialCheckout SSR 時点のチェックアウト
 * @param publicI18n      公開 i18n
 * @param t               翻訳
 */
export function useEcCheckoutPage(
  initialCheckout: PublicEcCheckout,
  publicI18n: PublicI18nPayload,
  t: (key: string) => string,
) {
  const router = useRouter();
  const clientTokenRef = useRef(createCheckoutClientToken());
  const [checkout, setCheckout] = useState(initialCheckout);
  const [draft, setDraft] = useState<PublicEcCheckoutDraft>(() => ({
    ...initialCheckout.draft,
    buyerCountry: initialEcBuyerCountry(
      initialCheckout.buyerCountryTaxEnabled,
      initialCheckout.draft.buyerCountry,
      initialCheckout.shippingCountryOptions,
    ),
  }));
  const [pending, setPending] = useState<'idle' | 'zone' | 'country' | 'place'>(
    'idle',
  );
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  /**
   * 下書きを API へ送る
   *
   * @param nextDraft 送信する下書き
   */
  async function persist(
    nextDraft: PublicEcCheckoutDraft,
  ): Promise<PublicEcCheckout> {
    const next = await updateBrowserEcCheckout(nextDraft);
    setCheckout(next);
    setDraft(next.draft);

    return next;
  }

  /**
   * API 失敗をバナーとフィールドエラーに載せる
   *
   * @param err         例外
   * @param fallbackKey 非 API エラー時の文言キー
   */
  function applyClientError(err: unknown, fallbackKey: string): void {
    if (err instanceof ApiClientError) {
      setFieldErrors(err.fieldErrors);
      setError(
        err.fieldErrors.order ??
          (Object.keys(err.fieldErrors).length > 0
            ? t('ui.ec.checkoutValidationSummary')
            : err.message),
      );
      return;
    }
    setFieldErrors({});
    setError(t(fallbackKey));
  }

  /**
   * 入力変更時に該当フィールドのエラーを消す
   *
   * @param key フィールドキー
   */
  function clearFieldError(key: string): void {
    clearFormFieldError(setFieldErrors, setError, key);
  }

  /**
   * 下書きを保存し、返ってきた送料・合計に切り替える
   *
   * @param nextDraft 送信する下書き
   * @param kind      更新中の種類
   */
  async function updateDraft(
    nextDraft: PublicEcCheckoutDraft,
    kind: 'zone' | 'country',
  ): Promise<void> {
    setDraft(nextDraft);
    setPending(kind);
    setError(null);
    setFieldErrors({});
    try {
      await persist(nextDraft);
    } catch (e) {
      applyClientError(e, 'ui.ec.checkoutUpdateFailed');
    } finally {
      setPending('idle');
    }
  }

  /**
   * ゾーン選択時に送料を再計算する
   *
   * @param zoneId ゾーン ID
   */
  function handleZoneChange(zoneId: number | null): Promise<void> {
    return updateDraft({ ...draft, shippingZoneId: zoneId }, 'zone');
  }

  /**
   * 購入者の国・地域の選択時に、合計を選んだ国に合わせて計算し直す
   *
   * @param code 国コード。未選択は null
   */
  function handleBuyerCountryChange(code: string | null): Promise<void> {
    return updateDraft({ ...draft, buyerCountry: code }, 'country');
  }

  /**
   * 下書きを保存してから注文を確定する
   *
   * @param e フォーム送信
   */
  async function handlePlace(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setPending('place');
    setError(null);
    setFieldErrors({});
    try {
      await persist(draft);
      await placeBrowserEcOrder(clientTokenRef.current);
      router.push(publicHref('/shop/order-complete', publicI18n));
    } catch (err) {
      applyClientError(err, 'ui.ec.checkoutPlaceFailed');
      setPending('idle');
    }
  }

  return {
    checkout,
    draft,
    setDraft,
    pending,
    error,
    fieldErrors,
    clearFieldError,
    busy: pending !== 'idle',
    handleZoneChange,
    handleBuyerCountryChange,
    handlePlace,
  };
}

/**
 * 二重送信防止用の clientToken を生成する
 */
function createCheckoutClientToken(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }

  return `ec-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
