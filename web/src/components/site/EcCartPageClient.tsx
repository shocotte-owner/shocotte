'use client';

import { PublicEcPriceStack } from '@/components/site/PublicEcPriceStack';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { ApiClientError } from '@/lib/apiClientError';
import {
  removeBrowserEcCartLine,
  setBrowserEcCartLineQuantity,
} from '@/lib/browserClient/ecCart';
import { isEcUntaxedLine } from '@/lib/ecBuyerCountryTax';
import {
  formatPublicEcCartAmount,
  publicEcCartCurrency,
  type PublicEcCart,
  type PublicEcCartLine,
} from '@/lib/ecCart';
import { publicHref } from '@/lib/publicHref';
import { EcOrderTotalsSummary } from '@/modules/ec/EcOrderTotalsSummary';
import { ecViewShellClass } from '@/modules/ec/ecViewChrome';
import { PublicEcUntaxedLineNote } from '@/modules/ec/PublicEcUntaxedLineNote';
import Link from 'next/link';
import { useState } from 'react';

/**
 * 公開カート画面（行の数量変更・削除）
 *
 * @param initialCart SSR 時点のカート
 * @param hideChrome  テーマ view 差し込み時はページ枠・見出しを出さない
 */
export function EcCartPageClient({
  initialCart,
  hideChrome = false,
}: {
  initialCart: PublicEcCart;
  hideChrome?: boolean;
}) {
  const publicI18n = usePublicI18n();
  const { t, locale } = publicI18n;
  const [cart, setCart] = useState(initialCart);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  /**
   * 数量を変更する
   *
   * @param productId 商品 ID
   * @param quantity  数量
   */
  async function changeQuantity(
    productId: number,
    quantity: number,
  ): Promise<void> {
    setPendingId(productId);
    setError(null);
    try {
      const next =
        quantity < 1
          ? await removeBrowserEcCartLine(productId)
          : await setBrowserEcCartLineQuantity(productId, quantity);
      setCart(next);
    } catch (e) {
      setError(
        e instanceof ApiClientError ? e.message : t('ui.ec.cartUpdateFailed'),
      );
    } finally {
      setPendingId(null);
    }
  }

  /**
   * 行を削除する
   *
   * @param productId 商品 ID
   */
  async function removeLine(productId: number): Promise<void> {
    await changeQuantity(productId, 0);
  }

  return (
    <div
      className={ecViewShellClass(
        hideChrome,
        'mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6',
      )}
    >
      {hideChrome ? null : (
        <header className='space-y-2'>
          <p>
            <Link
              href={publicHref('/shop', publicI18n)}
              className='text-sm text-accent hover:underline'
            >
              {t('ui.ec.backToCatalog')}
            </Link>
          </p>
          <h1 className='text-2xl font-bold'>{t('ui.ec.cartTitle')}</h1>
        </header>
      )}
      {error ? <p className='text-sm text-red-600'>{error}</p> : null}
      {cart.lines.length === 0 ? (
        <p className='text-sm text-muted'>{t('ui.ec.cartEmpty')}</p>
      ) : (
        <ul className='space-y-4'>
          {cart.lines.map((line) => (
            <EcCartLineRow
              key={line.productId}
              line={line}
              locale={locale}
              money={publicEcCartCurrency(cart)}
              pending={pendingId === line.productId}
              untaxed={isEcUntaxedLine(cart.taxTreatment, line.fulfillmentType)}
              onQuantityChange={changeQuantity}
              onRemove={removeLine}
            />
          ))}
        </ul>
      )}
      {cart.lines.length > 0 ? (
        <div className='space-y-4'>
          <EcOrderTotalsSummary cart={cart} locale={locale} />
          <p>
            <Link
              href={publicHref('/shop/checkout', publicI18n)}
              className='inline-flex w-full items-center justify-center rounded bg-accent px-4 py-2 text-sm font-medium text-white sm:w-auto'
            >
              {t('ui.ec.proceedToCheckout')}
            </Link>
          </p>
        </div>
      ) : null}
    </div>
  );
}

/**
 * カート行 1 件
 *
 * @param line             行
 * @param locale           表示 locale
 * @param money            通貨コードと表示
 * @param pending          更新中
 * @param untaxed          不課税の行か
 * @param onQuantityChange 数量変更
 * @param onRemove         削除
 */
function EcCartLineRow({
  line,
  locale,
  money,
  pending,
  untaxed,
  onQuantityChange,
  onRemove,
}: {
  line: PublicEcCartLine;
  locale: string;
  money: ReturnType<typeof publicEcCartCurrency>;
  pending: boolean;
  untaxed: boolean;
  onQuantityChange: (productId: number, quantity: number) => Promise<void>;
  onRemove: (productId: number) => Promise<void>;
}) {
  const publicI18n = usePublicI18n();
  const { t } = publicI18n;
  const quantityMax = line.purchaseQuantityCap;

  return (
    <li className='space-y-2 border-b border-border pb-4'>
      <div className='flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between'>
        <Link
          href={publicHref(`/shop/products/${line.slug}`, publicI18n)}
          className='text-lg text-accent hover:underline'
        >
          {line.name}
        </Link>
        <p className='text-sm'>
          {formatPublicEcCartAmount(line.lineTotal, locale, money)}
        </p>
      </div>
      <PublicEcUntaxedLineNote untaxed={untaxed} t={t} />
      <p className='text-sm text-muted'>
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
      <div className='flex flex-col gap-2 sm:flex-row sm:items-center'>
        <label className='text-sm'>
          <span className='mr-2 text-muted'>{t('ui.ec.quantity')}</span>
          <input
            type='number'
            min={1}
            max={quantityMax ?? undefined}
            defaultValue={line.quantity}
            key={`${line.productId}-${line.quantity}`}
            disabled={pending}
            onBlur={(e) => {
              const next = Number.parseInt(e.target.value, 10);
              if (
                !Number.isFinite(next) ||
                next < 1 ||
                next === line.quantity
              ) {
                e.target.value = String(line.quantity);
                return;
              }
              const clamped = clampCartQuantity(next, quantityMax);
              if (clamped === line.quantity) {
                e.target.value = String(line.quantity);
                return;
              }
              e.target.value = String(clamped);
              void onQuantityChange(line.productId, clamped);
            }}
            className='w-20 rounded border border-border bg-background px-2 py-1'
          />
        </label>
        <button
          type='button'
          disabled={pending}
          onClick={() => {
            void onRemove(line.productId);
          }}
          className='w-full rounded border border-border px-3 py-1.5 text-sm disabled:opacity-50 sm:w-auto'
        >
          {t('ui.ec.removeFromCart')}
        </button>
      </div>
    </li>
  );
}

/**
 * 数量を 1 以上にし、上限があるときだけそこで止める
 *
 * @param next 入力
 * @param cap  数量の上限。無いときは null
 */
function clampCartQuantity(next: number, cap: number | null): number {
  const atLeastOne = Math.max(1, next);
  if (cap === null) {
    return atLeastOne;
  }

  return Math.min(cap, atLeastOne);
}
