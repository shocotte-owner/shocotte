import { fetchPublicMemberEcOrderDocument } from '@/lib/ecMemberOrders';
import { publicHref } from '@/lib/publicHref';
import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import type { EcOrderDocumentKind } from '@/modules/ec/EcOrderDocumentPrintBody';
import { PublicEcOrderDocumentPrintBody } from '@/modules/ec/PublicEcOrderDocumentPrintBody';
import { PublicEcOrderDocumentPrintButton } from '@/modules/ec/PublicEcOrderDocumentPrintButton';
import Link from 'next/link';
import { match } from 'ts-pattern';

/**
 * 会員注文の通常帳票印刷画面
 *
 * @param orderNumber 注文番号
 * @param kind        帳票種別
 * @param locale      表示 locale
 * @param t           翻訳
 * @param publicI18n  公開 i18n
 */
export async function MemberEcOrderDocumentPrintView({
  orderNumber,
  kind,
  locale,
  t,
  publicI18n,
}: {
  orderNumber: string;
  kind: EcOrderDocumentKind;
  locale: string;
  t: (key: string) => string;
  publicI18n: PublicI18nPayload;
}) {
  const result = await fetchPublicMemberEcOrderDocument(orderNumber, kind);
  const backHref = publicHref(
    `/shop/orders/${encodeURIComponent(orderNumber)}`,
    publicI18n,
  );

  return match(result)
    .with({ kind: 'unavailable' }, () => (
      <div className='mx-auto max-w-2xl space-y-4 px-4 py-10 sm:px-6'>
        <h1 className='text-2xl font-bold'>{t('ui.ec.orderDetailTitle')}</h1>
        <p className='text-sm text-muted'>{t('ui.ec.orderHistoryNotFound')}</p>
        <p>
          <Link
            href={publicHref('/shop/orders', publicI18n)}
            className='text-sm font-medium text-accent underline-offset-2 hover:underline'
          >
            {t('ui.ec.backToOrderHistory')}
          </Link>
        </p>
      </div>
    ))
    .with({ kind: 'receiptUnavailable' }, () => (
      <div className='mx-auto max-w-2xl space-y-4 px-4 py-10 sm:px-6'>
        <h1 className='text-2xl font-bold'>
          {t('ui.ec.orderDocumentReceiptHeading')}
        </h1>
        <p className='text-sm text-muted'>
          {t('ui.ec.orderDocumentReceiptUnavailable')}
        </p>
        <p>
          <Link
            href={backHref}
            className='text-sm font-medium text-accent underline-offset-2 hover:underline'
          >
            {t('ui.ec.backToOrderDetail')}
          </Link>
        </p>
      </div>
    ))
    .with({ kind: 'ok' }, (r) => (
      <div
        data-ec-order-document-print=''
        className='mx-auto max-w-3xl space-y-4 px-4 py-8 sm:px-6 print:max-w-none print:space-y-0 print:px-0 print:py-0'
      >
        <div className='flex flex-col gap-2 print:hidden sm:flex-row sm:items-center sm:justify-between'>
          <Link
            href={backHref}
            className='text-sm font-medium text-accent underline-offset-2 hover:underline'
          >
            {t('ui.ec.backToOrderDetail')}
          </Link>
          <PublicEcOrderDocumentPrintButton
            label={t('ui.ec.orderDocumentPrint')}
          />
        </div>
        <PublicEcOrderDocumentPrintBody
          order={r.data.order}
          kind={r.data.kind}
          locale={locale}
          t={t}
        />
      </div>
    ))
    .exhaustive();
}
