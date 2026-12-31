import { publicHref } from '@/lib/publicHref';
import type { PublicTranslateFn } from '@/lib/publicI18nHelpers';
import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import { EcBankTransferPanel } from '@/modules/ec/EcBankTransferPanel';
import { EcOrderCompleteGuestRegisterPanel } from '@/modules/ec/EcOrderCompleteGuestRegisterPanel';
import { EcPublicBuyerNoteSection } from '@/modules/ec/EcPublicBuyerNoteSection';
import { EcOrderCompleteDocumentLinks } from '@/modules/ec/EcPublicOrderDocumentLinks';
import { EcPublicOrderItemsSection } from '@/modules/ec/EcPublicOrderItemsSection';
import { ecViewShellClass } from '@/modules/ec/ecViewChrome';
import type { EcOrderCompletePageProps } from '@/themes/_shared/contracts';
import Link from 'next/link';

/**
 * 注文完了の本体表示
 *
 * @param order             注文
 * @param locale            表示 locale
 * @param t                 翻訳
 * @param publicI18n        公開 i18n（href 用）
 * @param memberLoggedIn    会員ログイン済み（管理セッションは除く）
 * @param showGuestRegister ゲスト任意登録パネルを出すか
 * @param hideChrome        テーマ view 差し込み時はページ枠・見出しを出さない
 */
export async function EcOrderCompleteView({
  order,
  locale,
  t,
  publicI18n,
  memberLoggedIn,
  showGuestRegister,
  hideChrome = false,
}: EcOrderCompletePageProps) {
  return (
    <div
      className={ecViewShellClass(
        hideChrome,
        'mx-auto max-w-2xl space-y-8 px-4 py-10 sm:px-6',
      )}
    >
      {hideChrome ? null : (
        <header className='space-y-2'>
          <h1 className='text-2xl font-bold'>
            {t('ui.ec.orderCompleteTitle')}
          </h1>
          <p className='text-sm text-muted'>{t('ui.ec.orderCompleteLead')}</p>
        </header>
      )}
      <p className='text-sm'>
        <span className='text-muted'>{t('ui.ec.orderNumber')}</span>{' '}
        <span className='font-mono font-semibold'>{order.orderNumber}</span>
      </p>

      <EcBankTransferPanel bankTransfer={order.bankTransfer} t={t} />
      <EcPublicBuyerNoteSection buyerNote={order.buyerNote} t={t} />
      <EcPublicOrderItemsSection order={order} locale={locale} t={t} />
      <EcOrderCompleteDocumentLinks
        order={order}
        publicI18n={publicI18n}
        t={t}
      />

      {showGuestRegister || memberLoggedIn ? (
        <EcOrderCompleteGuestRegisterPanel
          contactEmail={order.contactEmail}
          contactName={order.contactName ?? ''}
          orderNumber={order.orderNumber}
          initialLoggedIn={memberLoggedIn}
        />
      ) : null}

      <p>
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

/**
 * 注文完了が取れないときの案内
 *
 * @param t 翻訳
 * @param publicI18n 公開 i18n
 */
export function EcOrderCompleteUnavailable({
  t,
  publicI18n,
}: {
  t: PublicTranslateFn;
  publicI18n: PublicI18nPayload;
}) {
  return (
    <div className='mx-auto max-w-2xl space-y-4 px-4 py-10 sm:px-6'>
      <h1 className='text-2xl font-bold'>
        {t('ui.ec.orderCompleteUnavailableTitle')}
      </h1>
      <p className='text-sm text-muted'>
        {t('ui.ec.orderCompleteUnavailableBody')}
      </p>
      <p>
        <Link
          href={publicHref('/shop/checkout', publicI18n)}
          className='text-sm font-medium text-accent underline-offset-2 hover:underline'
        >
          {t('ui.ec.backToCheckout')}
        </Link>
      </p>
    </div>
  );
}
