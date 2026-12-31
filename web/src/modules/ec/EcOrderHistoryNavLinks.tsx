import { publicHref } from '@/lib/publicHref';
import type { PublicTranslateFn } from '@/lib/publicI18nHelpers';
import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import Link from 'next/link';

/**
 * 注文履歴ヘッダの導線（マイページ戻り・送付先・ショップ）
 *
 * @param from       参照元
 * @param publicI18n locale 付き href
 * @param t          翻訳
 * @param className  リンク class
 */
export function EcOrderHistoryNavLinks({
  from,
  publicI18n,
  t,
  className,
}: {
  from: 'account' | null | undefined;
  publicI18n: PublicI18nPayload;
  t: PublicTranslateFn;
  className: string;
}) {
  return (
    <p className='flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-4'>
      {from === 'account' ? (
        <Link
          href={publicHref('/member/account', publicI18n)}
          className={className}
        >
          {t('ui.ec.backToMemberAccount')}
        </Link>
      ) : null}
      <Link
        href={publicHref('/shop/shipping', publicI18n)}
        className={className}
      >
        {t('ui.ec.editShippingProfile')}
      </Link>
      <Link href={publicHref('/shop', publicI18n)} className={className}>
        {t('ui.ec.backToShop')}
      </Link>
    </p>
  );
}
