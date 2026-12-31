'use client';

import { usePublicI18n } from '@/hooks/usePublicI18n';
import type { SiteNavItem } from '@/lib/siteMetadata';
import { SiteNavCurrentAnchor } from '@/themes/_shared/frame/SiteNavCurrentAnchor';
import { SiteNavDropdown } from '@/themes/_shared/frame/SiteNavDropdown';
import {
  isNavDropdownActive,
  withHorizontalNavLinkClass,
} from '@/themes/_shared/frame/siteNavActive';
import { usePathname } from 'next/navigation';
import { match } from 'ts-pattern';

/**
 * 取込テーマの nav list-map 用。link と dropdown の両方を描画する
 *
 * 部品 HTML のリンク class は linkClassName に載せる
 */
export function ImportedSiteNavItems({
  items,
  linkClassName,
}: {
  items: SiteNavItem[];
  linkClassName?: string;
}) {
  const pathname = usePathname();
  const { availableLocales } = usePublicI18n();
  const localeCodes = availableLocales.map((item) => item.code);
  const triggerClassName = withHorizontalNavLinkClass(linkClassName);

  return (
    <>
      {items.map((item, index) =>
        match(item)
          .with({ type: 'link' }, (navItem) => (
            <SiteNavCurrentAnchor
              key={`nav-link-${index}-${navItem.href}`}
              className={linkClassName}
              href={navItem.href}
            >
              {navItem.label}
            </SiteNavCurrentAnchor>
          ))
          .with({ type: 'dropdown' }, (dropdown) => (
            <SiteNavDropdown
              key={`nav-dd-${index}-${dropdown.label}`}
              label={dropdown.label}
              pathname={pathname}
              linkClassName={triggerClassName}
              isTriggerActive={isNavDropdownActive(
                pathname,
                dropdown.children,
                localeCodes,
              )}
              items={dropdown.children}
            />
          ))
          .exhaustive(),
      )}
    </>
  );
}
