import { toCanonicalAdminPathname } from '@/lib/adminPath';
import type { Ability, RoleSlug } from '@/lib/types';

/** 管理サイドバーナビ項目 */
export interface AdminNavItem {
  href: string;
  labelKey: string;
  ability?: Ability;
  /** いずれか 1 つでも持てば表示（`ability` より優先して評価しない。両方指定時は両方満たす） */
  anyOfAbilities?: readonly Ability[];
  /** 指定時はユーザーの role が含まれるときだけ表示（例: 権限マトリクスは admin のみ） */
  roles?: readonly RoleSlug[];
}

/** 管理画面サイドバーナビ（コア固定。モジュール分は registry が merge） */
export const CORE_ADMIN_NAV: AdminNavItem[] = [
  { href: '/admin/dashboard', labelKey: 'ui.nav.dashboard' },
  { href: '/admin/security', labelKey: 'ui.nav.security' },
  {
    href: '/admin/articles',
    labelKey: 'ui.nav.articles',
    ability: 'articles.manage',
  },
  { href: '/admin/pages', labelKey: 'ui.nav.pages', ability: 'pages.manage' },
  { href: '/admin/top', labelKey: 'ui.nav.top', ability: 'top.manage' },
  { href: '/admin/media', labelKey: 'ui.nav.media', ability: 'media.manage' },
  {
    href: '/admin/taxonomy',
    labelKey: 'ui.nav.taxonomy',
    ability: 'taxonomy.manage',
  },
  { href: '/admin/users', labelKey: 'ui.nav.users', ability: 'users.manage' },
  {
    href: '/admin/form-submissions',
    labelKey: 'ui.nav.formSubmissions',
    ability: 'inbox.view',
  },
  {
    href: '/admin/activity',
    labelKey: 'ui.nav.activity',
    ability: 'audit.view',
  },
  {
    href: '/admin/modules',
    labelKey: 'ui.nav.modules',
    ability: 'settings.manage',
  },
  {
    href: '/admin/settings',
    labelKey: 'ui.nav.settings',
    ability: 'settings.manage',
  },
];

/**
 * より具体的な兄弟 href が現在パスに一致するか
 */
function hasMoreSpecificAdminNavMatch(
  canon: string,
  href: string,
  navHrefs: readonly string[],
): boolean {
  return navHrefs.some(
    (other) =>
      other !== href &&
      other.startsWith(`${href}/`) &&
      (canon === other || canon.startsWith(`${other}/`)),
  );
}

/**
 * ナビ項目が現在パスと一致するか（第1セグメントは正規化して比較）
 *
 * navHrefs を渡すと、ネストした兄弟項目があるとき長い方だけをカレントにする
 */
export function isAdminNavActive(
  pathname: string,
  href: string,
  navHrefs: readonly string[] = [],
): boolean {
  const canon = toCanonicalAdminPathname(pathname);

  if (href === '/admin/dashboard') {
    return canon === href;
  }

  if (canon !== href && !canon.startsWith(`${href}/`)) {
    return false;
  }

  return !hasMoreSpecificAdminNavMatch(canon, href, navHrefs);
}
