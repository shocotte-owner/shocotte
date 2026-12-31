'use client';

import { useLocalizedPublicHref } from '@/hooks/useLocalizedPublicHref';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { usePathname } from 'next/navigation';
import type { ComponentPropsWithoutRef } from 'react';
import { isNavHrefActive, withHorizontalNavLinkClass } from './siteNavActive';

/**
 * 取込 nav のリンク。現在ページなら aria-current="page" を付ける
 *
 * 色は部品 HTML の aria-[current=page]: 指定があるときだけ変わる。
 * 件数は CMS。折り返してヘッダの高さを壊さない
 */
export function SiteNavCurrentAnchor({
  href = '',
  className,
  ...props
}: ComponentPropsWithoutRef<'a'>) {
  const pathname = usePathname();
  const { availableLocales } = usePublicI18n();
  const localizedHref = useLocalizedPublicHref(href);
  const isActive = isNavHrefActive(
    pathname,
    href,
    availableLocales.map((item) => item.code),
  );

  return (
    <a
      {...props}
      href={localizedHref}
      className={withHorizontalNavLinkClass(className)}
      data-shocotte-nav-link=''
      aria-current={isActive ? 'page' : undefined}
    />
  );
}
