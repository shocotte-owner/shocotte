import { usePublicI18n } from '@/hooks/usePublicI18n';
import {
  formatPublicEcCartAmount,
  publicEcCartCurrency,
  type PublicEcCart,
} from '@/lib/ecCart';
import { publicEcTaxRowLabel } from '@/lib/publicEcTaxDisplay';

/**
 * 小計・税・送料・合計（カート／チェックアウト共用）
 *
 * @param cart   カート
 * @param locale 表示 locale
 */
export function EcOrderTotalsSummary({
  cart,
  locale,
}: {
  cart: PublicEcCart;
  locale: string;
}) {
  const { t } = usePublicI18n();
  const money = publicEcCartCurrency(cart);
  const taxLabel = publicEcTaxRowLabel(
    cart.priceTaxMode,
    cart.taxTreatment,
    cart.lines,
    t,
  );
  const shippingLabel = cart.shippingResolved
    ? formatPublicEcCartAmount(cart.shippingAmount ?? 0, locale, money)
    : t('ui.ec.shippingUnresolved');
  const grandLabel =
    cart.grandTotal === null
      ? t('ui.ec.shippingUnresolved')
      : formatPublicEcCartAmount(cart.grandTotal, locale, money);

  return (
    <div className='space-y-2 border-t border-border pt-4 text-sm'>
      <p className='flex justify-between gap-4'>
        <span>{t('ui.ec.itemsSubtotal')}</span>
        <span>
          {formatPublicEcCartAmount(cart.itemsSubtotal, locale, money)}
        </span>
      </p>
      <p className='flex justify-between gap-4'>
        <span>{taxLabel}</span>
        <span>{formatPublicEcCartAmount(cart.itemsTax, locale, money)}</span>
      </p>
      <p className='flex justify-between gap-4'>
        <span>{t('ui.ec.shipping')}</span>
        <span>{shippingLabel}</span>
      </p>
      <p className='flex justify-between gap-4 text-base font-semibold'>
        <span>{t('ui.ec.grandTotal')}</span>
        <span>{grandLabel}</span>
      </p>
    </div>
  );
}
