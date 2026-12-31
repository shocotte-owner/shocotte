import {
  formatEcCurrencyAmount,
  type EcCurrencyFormat,
} from '@/lib/ecCurrency';
import {
  publicEcOfferLabels,
  type PublicEcDiscountOffer,
} from '@/lib/ecPriceSteps';
import type { PublicTranslateFn } from '@/lib/publicI18nHelpers';

/** 通常価格、販売価格、かかっている割引 */
export function PublicEcPriceStack({
  original,
  discounted,
  currency,
  t,
  campaignOffer,
  productOffer,
  discountedCount,
  quantity,
}: {
  original: number;
  campaign?: number;
  discounted: number;
  currency?: EcCurrencyFormat;
  t: PublicTranslateFn;
  campaignOffer?: PublicEcDiscountOffer | null;
  productOffer?: PublicEcDiscountOffer | null;
  /** 個別割引が付く個数。行の数量より少ないときだけ出す */
  discountedCount?: number;
  quantity?: number;
}) {
  const code = currency?.currencyCode ?? 'JPY';
  const display = currency?.currencyDisplay ?? null;
  const offerParts = publicEcOfferLabels(
    campaignOffer,
    productOffer,
    discountedCount,
  );

  return (
    <span className='inline-flex w-full flex-col gap-0.5'>
      <PublicEcPriceAmounts
        changed={original !== discounted}
        regular={formatEcCurrencyAmount(original, code, display)}
        sale={formatEcCurrencyAmount(discounted, code, display)}
        parts={offerParts}
        t={t}
      />
      {showDiscountedCount(discountedCount, quantity) ? (
        <span className='text-xs text-muted'>
          {t('ui.ec.discountedUnitCount', { count: discountedCount ?? 0 })}
        </span>
      ) : null}
    </span>
  );
}

/**
 * 割引があるときだけ通常価格を打ち消し、販売価格の先頭に表示名を付ける
 *
 * @param props 比較する金額と表示名
 */
function PublicEcPriceAmounts(props: {
  changed: boolean;
  regular: string;
  sale: string;
  parts: string[];
  t: PublicTranslateFn;
}) {
  if (!props.changed) {
    return <span className='w-full'>{props.sale}</span>;
  }

  return (
    <>
      <span className='w-full text-sm text-muted line-through'>
        {props.t('ui.ec.regularPrice')} {props.regular}
      </span>
      {props.parts.length > 0 ? (
        <span className='flex w-full min-w-0 flex-col items-start gap-0.5 text-xs text-muted'>
          {props.parts.map((part) => (
            <span key={part} className='whitespace-nowrap'>
              {part}
            </span>
          ))}
        </span>
      ) : null}
      <span className='w-full font-medium text-foreground'>
        {props.t('ui.ec.salePrice')} {props.sale}
      </span>
    </>
  );
}

/**
 * 一部の個数だけ個別割引が付くとき
 *
 * @param discountedCount 個別割引が付く個数
 * @param quantity 行の数量
 */
function showDiscountedCount(
  discountedCount: number | undefined,
  quantity: number | undefined,
): boolean {
  return (
    discountedCount !== undefined &&
    quantity !== undefined &&
    discountedCount > 0 &&
    discountedCount < quantity
  );
}
