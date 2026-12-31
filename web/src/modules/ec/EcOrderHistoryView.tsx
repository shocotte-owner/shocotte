import { fetchPublicEcCurrencyFormat } from '@/lib/ecCurrencyServer';
import { publicHref } from '@/lib/publicHref';
import { formatPublicEcOrderAmount } from '@/modules/ec/EcOrderCompleteTotals';
import { EcOrderHistoryNavLinks } from '@/modules/ec/EcOrderHistoryNavLinks';
import { ecViewShellClass } from '@/modules/ec/ecViewChrome';
import type { EcOrderHistoryPageProps } from '@/themes/_shared/contracts';
import { PublicPagination } from '@/themes/_shared/PublicPagination';
import Link from 'next/link';

/**
 * 会員注文一覧の listPath（from をページ送りに残す）
 *
 * @param from 参照元
 */
function orderHistoryListPath(from: 'account' | null | undefined): string {
  return from === 'account' ? '/shop/orders?from=account' : '/shop/orders';
}

/**
 * 製品既定の会員注文一覧（ページネーション付き）
 *
 * @param orders     ページャ
 * @param locale     表示 locale
 * @param t          翻訳
 * @param publicI18n 公開 i18n
 * @param hideChrome テーマ view 差し込み時はページ枠・見出しを出さない
 * @param from       マイページからのときだけ戻りリンク
 */
export async function EcOrderHistoryView({
  orders,
  locale,
  t,
  publicI18n,
  hideChrome = false,
  from = null,
}: EcOrderHistoryPageProps) {
  const listPath = orderHistoryListPath(from);
  const money = await fetchPublicEcCurrencyFormat();
  const linkClass = 'text-sm text-accent hover:underline';

  return (
    <div
      className={ecViewShellClass(
        hideChrome,
        'mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6',
      )}
    >
      {hideChrome ? (
        from === 'account' ? (
          <p>
            <Link
              href={publicHref('/member/account', publicI18n)}
              className={linkClass}
            >
              {t('ui.ec.backToMemberAccount')}
            </Link>
          </p>
        ) : null
      ) : (
        <header className='space-y-2'>
          <h1 className='text-2xl font-bold'>{t('ui.ec.orderHistoryTitle')}</h1>
          <p className='text-sm text-muted'>{t('ui.ec.orderHistoryLead')}</p>
          <EcOrderHistoryNavLinks
            from={from}
            publicI18n={publicI18n}
            t={t}
            className={linkClass}
          />
        </header>
      )}

      {orders.data.length === 0 ? (
        <p className='text-sm text-muted'>{t('ui.ec.orderHistoryEmpty')}</p>
      ) : (
        <ul className='divide-y divide-border rounded border border-border'>
          {orders.data.map((order) => (
            <li key={order.orderNumber} className='px-4 py-3'>
              <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
                <div className='space-y-1'>
                  <Link
                    href={publicHref(
                      `/shop/orders/${encodeURIComponent(order.orderNumber)}`,
                      publicI18n,
                    )}
                    className='font-mono text-sm font-semibold text-accent hover:underline'
                  >
                    {order.orderNumber}
                  </Link>
                  <p className='text-sm text-muted'>
                    {t(`ui.ec.orderStatus.${order.status}`)}
                    {order.createdAt !== null ? (
                      <>
                        {' · '}
                        {new Intl.DateTimeFormat(locale || 'ja', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        }).format(new Date(order.createdAt))}
                      </>
                    ) : null}
                  </p>
                </div>
                <p className='text-sm font-medium sm:text-right'>
                  {formatPublicEcOrderAmount(
                    order.totalAmount,
                    locale,
                    order.currencyCode,
                    money.currencyDisplay,
                  )}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <PublicPagination
        listPath={listPath}
        paginator={orders}
        locale={publicI18n}
        t={t}
      />
    </div>
  );
}
