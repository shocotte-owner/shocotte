import { fetchPublicEcOrderDocument } from '@/lib/fetchPublicEcOrderDocument';
import { publicHref } from '@/lib/publicHref';
import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import { EcOrderCompleteUnavailable } from '@/modules/ec/EcOrderCompleteView';
import type { EcOrderDocumentKind } from '@/modules/ec/EcOrderDocumentPrintBody';
import { PublicEcOrderDocumentPrintBody } from '@/modules/ec/PublicEcOrderDocumentPrintBody';
import { PublicEcOrderDocumentPrintButton } from '@/modules/ec/PublicEcOrderDocumentPrintButton';
import Link from 'next/link';
import { match } from 'ts-pattern';

/**
 * 公開通常帳票の印刷画面
 */
export async function PublicEcOrderDocumentPrintView({
  kind,
  locale,
  t,
  publicI18n,
}: {
  kind: EcOrderDocumentKind;
  locale: string;
  t: (key: string) => string;
  publicI18n: PublicI18nPayload;
}) {
  const result = await fetchPublicEcOrderDocument(kind);

  return match(result)
    .with({ kind: 'unavailable' }, () => (
      <EcOrderCompleteUnavailable t={t} publicI18n={publicI18n} />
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
            href={publicHref('/shop/order-complete', publicI18n)}
            className='text-sm font-medium text-accent underline-offset-2 hover:underline'
          >
            {t('ui.ec.orderDocumentBackToComplete')}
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
            href={publicHref('/shop/order-complete', publicI18n)}
            className='text-sm font-medium text-accent underline-offset-2 hover:underline'
          >
            {t('ui.ec.orderDocumentBackToComplete')}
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
