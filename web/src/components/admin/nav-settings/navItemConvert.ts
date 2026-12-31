import type {
  SiteNavDropdown,
  SiteNavItem,
  SiteNavLink,
} from '@/lib/siteMetadata';

/** 通常リンクをプルダウンへ（表示名を見出し、元 URL を先頭の子に） */
export function linkToDropdown(item: SiteNavLink): SiteNavDropdown {
  return {
    type: 'dropdown',
    label: item.label,
    children: [{ type: 'link', label: item.label, href: item.href }],
  };
}

/** プルダウンを通常リンクへ（見出し＋先頭子の URL） */
export function dropdownToLink(item: SiteNavDropdown): SiteNavLink {
  const first = item.children[0];
  return {
    type: 'link',
    label: item.label,
    href: first?.href && first.href !== '' ? first.href : '/',
  };
}

/** 種別変換の結果型ガード用 */
export type NavItemConvertResult = SiteNavItem;
