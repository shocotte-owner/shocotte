import { PublicEcPriceStack } from '@/components/site/PublicEcPriceStack';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { isEcUntaxedLine } from '@/lib/ecBuyerCountryTax';
import {
  formatPublicEcCartAmount,
  publicEcCartCurrency,
  type PublicEcCart,
} from '@/lib/ecCart';
import { PublicEcUntaxedLineNote } from '@/modules/ec/PublicEcUntaxedLineNote';

/**
 * チェックアウトの明細と、この確定で記録する支払方法
 *
 * 支払方法は EcOrderPlacementService が記録する銀行振込。選択 UI は置かない。
 *
 * @param cart   公開カート
 * @param locale 表示 locale
 */
export function EcCheckoutOrderReview({
  cart,
  locale,
}: {
  cart: PublicEcCart;
  locale: string;
}) {
  const { t } = usePublicI18n();
  const money = publicEcCartCurrency(cart);

  return (
    <div className='space-y-4 text-sm'>
      <ul className='space-y-4'>
        {cart.lines.map((line) => (
          <li
            key={line.productId}
            className='space-y-1 border-b border-border pb-4'
          >
            <div className='flex justify-between gap-4'>
              <span>{line.name}</span>
              <span>
                {formatPublicEcCartAmount(line.lineTotal, locale, money)}
              </span>
            </div>
            <PublicEcUntaxedLineNote
              untaxed={isEcUntaxedLine(cart.taxTreatment, line.fulfillmentType)}
              t={t}
            />
            <p className='text-muted'>
              {t('ui.ec.quantity')}: {line.quantity}
            </p>
            <p className='text-muted'>
              <PublicEcPriceStack
                original={line.originalUnitPrice ?? line.unitPrice}
                campaign={line.campaignUnitPrice ?? line.unitPrice}
                discounted={line.discountedUnitPrice ?? line.unitPrice}
                campaignOffer={line.campaignOffer}
                productOffer={line.productOffer}
                currency={money}
                t={t}
                discountedCount={line.individuallyDiscountedQuantity}
                quantity={line.quantity}
              />
            </p>
          </li>
        ))}
      </ul>
      <p className='flex justify-between gap-4'>
        <span>{t('ui.ec.paymentMethod')}</span>
        <span>{t('ui.ec.checkoutPaymentBankTransfer')}</span>
      </p>
    </div>
  );
}
