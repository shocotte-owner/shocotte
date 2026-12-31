'use client';

import { usePublicI18n } from '@/hooks/usePublicI18n';
import { ApiClientError } from '@/lib/apiClientError';
import { addBrowserEcCartLine } from '@/lib/browserClient/ecCart';
import { publicHref } from '@/lib/publicHref';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

/**
 * 商品詳細のカート追加（クライアント）
 *
 * @param productId   商品 ID
 * @param maxQuantity 数量の上限。無いときは null
 */
export function EcAddToCartClient({
  productId,
  maxQuantity,
}: {
  productId: number;
  maxQuantity: number | null;
}) {
  const publicI18n = usePublicI18n();
  const { t } = publicI18n;
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  /**
   * カートへ追加する
   */
  async function handleAdd(): Promise<void> {
    setPending(true);
    setError(null);
    try {
      await addBrowserEcCartLine(productId, quantity);
      setAdded(true);
      router.refresh();
    } catch (e) {
      setError(
        e instanceof ApiClientError ? e.message : t('ui.ec.addToCartFailed'),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className='space-y-3 border-t border-border pt-4'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-end'>
        <label className='block text-sm'>
          <span className='mb-1 block text-muted'>{t('ui.ec.quantity')}</span>
          <input
            type='number'
            min={1}
            max={maxQuantity ?? undefined}
            value={quantity}
            disabled={pending}
            onChange={(e) => {
              const next = Number.parseInt(e.target.value, 10);
              if (!Number.isFinite(next)) {
                setQuantity(1);
                return;
              }
              setQuantity(clampPurchaseQuantity(next, maxQuantity));
            }}
            className='w-full rounded border border-border bg-background px-3 py-2 sm:w-24'
          />
        </label>
        <button
          type='button'
          disabled={pending || (maxQuantity !== null && maxQuantity < 1)}
          onClick={() => {
            void handleAdd();
          }}
          className='w-full rounded bg-accent px-4 py-2 text-sm text-white disabled:opacity-50 sm:w-auto'
        >
          {pending ? t('ui.ec.addingToCart') : t('ui.ec.addToCart')}
        </button>
      </div>
      {error ? <p className='text-sm text-red-600'>{error}</p> : null}
      {added ? (
        <p className='text-sm'>
          {t('ui.ec.addedToCart')}{' '}
          <Link
            href={publicHref('/shop/cart', publicI18n)}
            className='text-accent hover:underline'
          >
            {t('ui.ec.viewCart')}
          </Link>
        </p>
      ) : null}
    </div>
  );
}

/**
 * 数量を 1 以上にし、上限があるときだけそこで止める
 *
 * @param next 入力
 * @param cap  数量の上限。無いときは null
 */
function clampPurchaseQuantity(next: number, cap: number | null): number {
  const atLeastOne = Math.max(1, next);
  if (cap === null) {
    return atLeastOne;
  }

  return Math.min(cap, atLeastOne);
}
