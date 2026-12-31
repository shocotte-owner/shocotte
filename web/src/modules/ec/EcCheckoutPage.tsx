import { EcCheckoutPageClient } from '@/components/site/EcCheckoutPageClient';
import { sanitizeHtml } from '@/lib/html';
import type { EcCheckoutPageProps } from '@/themes/_shared/contracts';

/**
 * 製品既定の公開チェックアウト（テーマ部品無し時はフル枠。取込テーマは hideChrome）
 *
 * @param checkout   SSR 取得済みチェックアウト
 * @param hideChrome テーマ view 差し込み時は true
 */
export async function EcCheckoutPage({
  checkout,
  hideChrome = false,
}: EcCheckoutPageProps) {
  const legalNoticeHtml = checkout.checkoutLegalNoticeHtml
    ? await sanitizeHtml(checkout.checkoutLegalNoticeHtml)
    : '';

  return (
    <EcCheckoutPageClient
      initialCheckout={checkout}
      hideChrome={hideChrome}
      legalNoticeHtml={legalNoticeHtml}
    />
  );
}
