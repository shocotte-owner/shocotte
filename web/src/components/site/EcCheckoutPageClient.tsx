'use client';

import { usePublicI18n } from '@/hooks/usePublicI18n';
import type { PublicEcCheckout } from '@/lib/ecCheckout';
import { publicHref } from '@/lib/publicHref';
import { EcCheckoutBuyerCountryField } from '@/modules/ec/EcCheckoutBuyerCountryField';
import { EcCheckoutDraftFields } from '@/modules/ec/EcCheckoutDraftFields';
import { EcCheckoutFormActions } from '@/modules/ec/EcCheckoutFormActions';
import { EcCheckoutOrderReview } from '@/modules/ec/EcCheckoutOrderReview';
import { EcOrderTotalsSummary } from '@/modules/ec/EcOrderTotalsSummary';
import { ecViewShellClass } from '@/modules/ec/ecViewChrome';
import { useEcCheckoutPage } from '@/modules/ec/useEcCheckoutPage';
import Link from 'next/link';

/**
 * 公開チェックアウト画面（注文確定）
 *
 * @param initialCheckout  SSR 時点のチェックアウト
 * @param hideChrome       テーマ view 差し込み時はページ枠・見出しを出さない
 * @param legalNoticeHtml  無害化済みの注文確定前の案内。空なら出さない
 */
export function EcCheckoutPageClient({
  initialCheckout,
  hideChrome = false,
  legalNoticeHtml,
}: {
  initialCheckout: PublicEcCheckout;
  hideChrome?: boolean;
  legalNoticeHtml: string;
}) {
  const publicI18n = usePublicI18n();
  const { t, locale } = publicI18n;
  const {
    checkout,
    draft,
    setDraft,
    pending,
    error,
    fieldErrors,
    clearFieldError,
    busy,
    handleZoneChange,
    handleBuyerCountryChange,
    handlePlace,
  } = useEcCheckoutPage(initialCheckout, publicI18n, t);

  return (
    <div
      className={ecViewShellClass(
        hideChrome,
        'mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6',
      )}
    >
      {hideChrome ? null : <EcCheckoutPageHeader />}
      {error ? <p className='text-sm text-red-600'>{error}</p> : null}
      <form
        onSubmit={(e) => {
          void handlePlace(e);
        }}
        className='space-y-6'
      >
        <EcCheckoutDraftFields
          draft={draft}
          shippingZones={checkout.shippingZones}
          requiresShipping={checkout.requiresShipping}
          postalLookupAvailable={checkout.postalLookupAvailable}
          defaultCountryCode={checkout.defaultCountryCode}
          shippingCountryOptions={checkout.shippingCountryOptions}
          disabled={busy}
          fieldErrors={fieldErrors}
          onDraftChange={setDraft}
          onZoneChange={(zoneId) => {
            void handleZoneChange(zoneId);
          }}
          onClearFieldError={clearFieldError}
        />
        {checkout.buyerCountryTaxEnabled ? (
          <EcCheckoutBuyerCountryField
            buyerCountry={draft.buyerCountry}
            defaultCountryCode={checkout.defaultCountryCode}
            countryOptions={checkout.shippingCountryOptions}
            disabled={busy}
            error={fieldErrors.buyerCountry}
            onCountryChange={(code) => {
              void handleBuyerCountryChange(code);
            }}
          />
        ) : null}
        <EcCheckoutOrderReview cart={checkout.cart} locale={locale} />
        <EcOrderTotalsSummary cart={checkout.cart} locale={locale} />
        <EcCheckoutFormActions
          disabled={
            busy ||
            draft.contactEmail.trim() === '' ||
            !(draft.contactName ?? '').trim()
          }
          placeLabel={
            pending === 'place'
              ? t('ui.ec.checkoutPlacing')
              : t('ui.ec.checkoutPlace')
          }
          legalNoticeHtml={legalNoticeHtml}
        />
      </form>
    </div>
  );
}

/** チェックアウトの見出しと、カート・配送先へ戻るリンク */
function EcCheckoutPageHeader() {
  const publicI18n = usePublicI18n();
  const { t } = publicI18n;

  return (
    <header className='space-y-2'>
      <p className='flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-4'>
        <Link
          href={publicHref('/shop/cart', publicI18n)}
          className='text-sm text-accent hover:underline'
        >
          {t('ui.ec.backToCart')}
        </Link>
        <Link
          href={publicHref('/shop/shipping?from=checkout', publicI18n)}
          className='text-sm text-accent hover:underline'
        >
          {t('ui.ec.editShippingProfile')}
        </Link>
      </p>
      <h1 className='text-2xl font-bold'>{t('ui.ec.checkoutTitle')}</h1>
      <p className='text-sm text-muted'>{t('ui.ec.checkoutPlaceLead')}</p>
    </header>
  );
}
