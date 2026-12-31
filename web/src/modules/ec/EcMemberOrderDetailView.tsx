import { publicHref } from '@/lib/publicHref';
import { EcBankTransferPanel } from '@/modules/ec/EcBankTransferPanel';
import { EcPublicBuyerNoteSection } from '@/modules/ec/EcPublicBuyerNoteSection';
import { EcMemberOrderDocumentLinks } from '@/modules/ec/EcPublicOrderDocumentLinks';
import { EcPublicOrderItemsSection } from '@/modules/ec/EcPublicOrderItemsSection';
import { ecViewShellClass } from '@/modules/ec/ecViewChrome';
import type { EcOrderDetailPageProps } from '@/themes/_shared/contracts';
import Link from 'next/link';

/**
 * 会員向け注文詳細（製品既定）
 *
 * @param order      注文
 * @param locale     表示 locale
 * @param t          翻訳
 * @param publicI18n 公開 i18n
 * @param hideChrome テーマ view 差し込み時はページ枠・見出しを出さない
 */
export function EcMemberOrderDetailView({
  order,
  locale,
  t,
  publicI18n,
  hideChrome = false,
}: EcOrderDetailPageProps) {
  const orderPath = `/shop/orders/${encodeURIComponent(order.orderNumber)}`;

  return (
    <div
      className={ecViewShellClass(
        hideChrome,
        'mx-auto max-w-2xl space-y-8 px-4 py-10 sm:px-6',
      )}
    >
      {hideChrome ? null : (
        <header className='space-y-2'>
          <h1 className='text-2xl font-bold'>{t('ui.ec.orderDetailTitle')}</h1>
        </header>
      )}
      <p className='text-sm'>
        <span className='text-muted'>{t('ui.ec.orderNumber')}</span>{' '}
        <span className='font-mono font-semibold'>{order.orderNumber}</span>
      </p>
      <p className='text-sm text-muted'>
        {t(`ui.ec.orderStatus.${order.status}`)}
      </p>

      {order.status === 'pending_payment' ? (
        <EcBankTransferPanel bankTransfer={order.bankTransfer} t={t} />
      ) : null}

      <EcPublicBuyerNoteSection buyerNote={order.buyerNote} t={t} />
      <EcPublicOrderItemsSection order={order} locale={locale} t={t} />
      <EcMemberOrderDocumentLinks
        order={order}
        orderPath={orderPath}
        publicI18n={publicI18n}
        t={t}
      />

      <p className='flex flex-col gap-2 sm:flex-row sm:gap-4'>
        <Link
          href={publicHref('/shop/orders', publicI18n)}
          className='text-sm font-medium text-accent underline-offset-2 hover:underline'
        >
          {t('ui.ec.backToOrderHistory')}
        </Link>
        <Link
          href={publicHref('/shop', publicI18n)}
          className='text-sm font-medium text-accent underline-offset-2 hover:underline'
        >
          {t('ui.ec.backToShop')}
        </Link>
      </p>
    </div>
  );
}
