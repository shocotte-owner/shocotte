'use client';

import { LocalizedPublicLink } from '@/components/site/LocalizedPublicLink';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import type { SiteNavItem } from '@/lib/siteMetadata';
import type { SiteNavProps } from '@/themes/_shared/contracts';
import { usePathname } from 'next/navigation';
import { match } from 'ts-pattern';
import {
  isNavDropdownActive,
  isNavHrefActive,
  resolveNavLinkClass,
  withHorizontalNavLinkClass,
} from './siteNavActive';
import { SiteNavDropdown } from './SiteNavDropdown';

/** variant に応じたリンク class */
function navLinkClass(
  variant: SiteNavProps['variant'],
  linkClassName?: string,
) {
  if (linkClassName) {
    return variant === 'horizontal'
      ? withHorizontalNavLinkClass(linkClassName)
      : linkClassName;
  }

  return variant === 'bottom'
    ? 'flex flex-1 flex-col items-center gap-0.5 px-2 py-2 text-xs text-muted'
    : 'shrink-0';
}

/** ナビ 1 項目を描画 */
function renderNavItem(
  item: SiteNavItem,
  index: number,
  pathname: string,
  linkClassName: string | undefined,
  activeLinkClassName: string | undefined,
  opensUpward: boolean,
  availableLocales: readonly string[],
) {
  return match(item)
    .with({ type: 'link' }, (link) => {
      const isActive = isNavHrefActive(pathname, link.href, availableLocales);

      return (
        <LocalizedPublicLink
          key={`nav-link-${index}-${link.href}`}
          href={link.href}
          className={resolveNavLinkClass(
            linkClassName,
            activeLinkClassName,
            isActive,
          )}
          aria-current={isActive ? 'page' : undefined}
        >
          {link.label}
        </LocalizedPublicLink>
      );
    })
    .with({ type: 'dropdown' }, (dropdown) => (
      <SiteNavDropdown
        key={`nav-dd-${index}-${dropdown.label}`}
        label={dropdown.label}
        pathname={pathname}
        linkClassName={linkClassName}
        activeLinkClassName={activeLinkClassName}
        isTriggerActive={isNavDropdownActive(
          pathname,
          dropdown.children,
          availableLocales,
        )}
        opensUpward={opensUpward}
        items={dropdown.children}
      />
    ))
    .exhaustive();
}

/** 公開サイトナビ（横並び / 下部固定など layout が配置を決める） */
export function SiteNav({
  items,
  className,
  linkClassName,
  activeLinkClassName,
  variant = 'horizontal',
  dropdownOpensUpward = false,
}: SiteNavProps) {
  const pathname = usePathname();
  const { t, availableLocales } = usePublicI18n();
  const localeCodes = availableLocales.map((item) => item.code);

  if (items.length === 0) {
    return null;
  }

  const resolvedLinkClass = navLinkClass(variant, linkClassName);
  const opensUpward = variant === 'bottom' || dropdownOpensUpward;

  return (
    <nav
      className={className}
      aria-label={variant === 'bottom' ? t('ui.nav.mobileAria') : undefined}
    >
      {items.map((item, index) =>
        renderNavItem(
          item,
          index,
          pathname,
          resolvedLinkClass,
          activeLinkClassName,
          opensUpward,
          localeCodes,
        ),
      )}
    </nav>
  );
}
