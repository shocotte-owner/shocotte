import type { PublicEcOrder } from '@/lib/ecOrder';
import { publicHref } from '@/lib/publicHref';
import type { PublicTranslateFn } from '@/lib/publicI18nHelpers';
import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import { canShowPublicOrderReceipt } from '@/modules/ec/PublicEcOrderDocumentPrintBody';
import Link from 'next/link';

/**
 * 公開注文の控え・領収リンク
 *
 * @param slipHref    控え URL（locale 付き）
 * @param receiptHref 領収 URL（locale 付き）。出せないときは null
 * @param t           翻訳
 */
export function EcPublicOrderDocumentLinks({
  slipHref,
  receiptHref,
  t,
}: {
  slipHref: string;
  receiptHref: string | null;
  t: PublicTranslateFn;
}) {
  return (
    <div className='flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-4'>
      <Link
        href={slipHref}
        className='text-sm font-medium text-accent underline-offset-2 hover:underline'
      >
        {t('ui.ec.orderDocumentSlip')}
      </Link>
      {receiptHref !== null ? (
        <Link
          href={receiptHref}
          className='text-sm font-medium text-accent underline-offset-2 hover:underline'
        >
          {t('ui.ec.orderDocumentReceipt')}
        </Link>
      ) : null}
    </div>
  );
}

/**
 * 注文完了ルート向けの控え・領収リンクを組み立てる
 *
 * @param order      注文
 * @param publicI18n 公開 i18n
 * @param t          翻訳
 */
export function EcOrderCompleteDocumentLinks({
  order,
  publicI18n,
  t,
}: {
  order: PublicEcOrder;
  publicI18n: PublicI18nPayload;
  t: PublicTranslateFn;
}) {
  return (
    <EcPublicOrderDocumentLinks
      slipHref={publicHref('/shop/order-complete/documents/slip', publicI18n)}
      receiptHref={
        canShowPublicOrderReceipt(order.status)
          ? publicHref('/shop/order-complete/documents/receipt', publicI18n)
          : null
      }
      t={t}
    />
  );
}

/**
 * 会員注文詳細向けの控え・領収リンクを組み立てる
 *
 * @param order      注文
 * @param orderPath  `/shop/orders/{number}`
 * @param publicI18n 公開 i18n
 * @param t          翻訳
 */
export function EcMemberOrderDocumentLinks({
  order,
  orderPath,
  publicI18n,
  t,
}: {
  order: PublicEcOrder;
  orderPath: string;
  publicI18n: PublicI18nPayload;
  t: PublicTranslateFn;
}) {
  return (
    <EcPublicOrderDocumentLinks
      slipHref={publicHref(`${orderPath}/documents/slip`, publicI18n)}
      receiptHref={
        canShowPublicOrderReceipt(order.status)
          ? publicHref(`${orderPath}/documents/receipt`, publicI18n)
          : null
      }
      t={t}
    />
  );
}
