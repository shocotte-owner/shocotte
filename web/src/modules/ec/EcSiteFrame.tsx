'use client';

import { LocalizedPublicLink } from '@/components/site/LocalizedPublicLink';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { fetchBrowserEcCart } from '@/lib/browserClient/ecCart';
import {
  EC_CART_COUNT_EVENT,
  publicEcCartItemCount,
} from '@/lib/ecCartItemCount';
import { useEffect, useState } from 'react';

/** ヘッダーカートアイコンの SVG サイズ */
const iconClassName = 'h-5 w-5 shrink-0';

/**
 * カートアイコン（装飾。ラベルはリンクの aria-label）
 */
function EcCartHeaderIcon() {
  return (
    <svg
      className={iconClassName}
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.5'
      aria-hidden='true'
    >
      <path
        strokeLinecap='round'
        strokeLinejoin='round'
        d='M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121 0 2.12-.752 2.378-1.845l1.272-5.385A1.125 1.125 0 0 0 19.035 6H5.146M7.5 14.25 5.106 5.272M16.5 17.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm-8.25 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z'
      />
    </svg>
  );
}

/**
 * ec 有効時の公開ヘッダー注入（カートアイコン → /shop/cart）
 */
export function EcSiteFrame() {
  const { t } = usePublicI18n();
  const count = useEcHeaderCartCount();
  const label =
    count > 0 ? t('ui.ec.cartIconCount', { count }) : t('ui.ec.viewCart');

  return (
    <LocalizedPublicLink
      href='/shop/cart'
      aria-label={label}
      className='relative inline-flex shrink-0 items-center text-foreground transition hover:text-accent'
      data-testid='ec-header-cart-link'
    >
      <EcCartHeaderIcon />
      {count > 0 ? (
        <span
          className='absolute -top-2 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] leading-none text-white'
          data-testid='ec-header-cart-count'
        >
          {count}
        </span>
      ) : null}
    </LocalizedPublicLink>
  );
}

/**
 * ヘッダーに出すカート点数。空は 0
 */
function useEcHeaderCartCount(): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void fetchBrowserEcCart()
      .then((cart) => {
        if (!cancelled) {
          setCount(publicEcCartItemCount(cart.lines));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCount(0);
        }
      });

    /** 追加・変更・削除・注文確定のあとに点数を受け取る */
    function onCount(event: Event): void {
      const detail = (event as CustomEvent<number>).detail;
      if (typeof detail === 'number') {
        setCount(detail);
      }
    }

    window.addEventListener(EC_CART_COUNT_EVENT, onCount);

    return () => {
      cancelled = true;
      window.removeEventListener(EC_CART_COUNT_EVENT, onCount);
    };
  }, []);

  return count;
}
