import { LocalizedPublicLink } from '@/components/site/LocalizedPublicLink';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import {
  fetchBrowserEcMemberAccountLinks,
  type EcMemberAccountLinks,
} from '@/lib/browserClient/ecMemberAccountLinks';
import { useEffect, useState } from 'react';

/**
 * 会員マイページの EC 導線（ec 有効時のみ API が返り、注文履歴は常時・送付先は設定次第）
 */
export function MemberEcAccountLinksSection() {
  const { t } = usePublicI18n();
  const [links, setLinks] = useState<EcMemberAccountLinks | null>(null);

  useEffect(() => {
    void fetchBrowserEcMemberAccountLinks().then(setLinks);
  }, []);

  if (links === null) {
    return null;
  }

  const showOrders = links.orderHistoryLinkEnabled;
  const showShipping = links.shippingProfileLinkEnabled;
  if (!showOrders && !showShipping) {
    return null;
  }

  return (
    <section className='space-y-4 rounded border border-border p-4'>
      <h2 className='font-semibold'>
        {t('ui.ec.memberAccountEcLinksHeading')}
      </h2>
      {showOrders ? (
        <div className='space-y-1'>
          <p className='text-sm text-muted'>{t('ui.ec.orderHistoryLead')}</p>
          <LocalizedPublicLink
            href='/shop/orders?from=account'
            className='inline-block text-sm text-accent hover:underline'
          >
            {t('ui.ec.orderHistoryTitle')}
          </LocalizedPublicLink>
        </div>
      ) : null}
      {showShipping ? (
        <div className='space-y-1'>
          <p className='text-sm text-muted'>
            {t('ui.ec.memberShippingProfileLinkLead')}
          </p>
          <LocalizedPublicLink
            href='/shop/shipping?from=account'
            className='inline-block text-sm text-accent hover:underline'
          >
            {t('ui.ec.editShippingProfile')}
          </LocalizedPublicLink>
        </div>
      ) : null}
    </section>
  );
}
