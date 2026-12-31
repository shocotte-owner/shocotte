import type { Ability } from '@/lib/types';

/** ユーザー管理ハブ／横サブナビが共有するリンク */
export const USERS_ADMIN_LINKS = [
  {
    href: '/admin/users',
    labelKey: 'ui.nav.usersOverview',
    ability: 'users.manage',
  },
  {
    href: '/admin/users/new',
    labelKey: 'ui.nav.usersNew',
    titleKey: 'ui.pageMeta.usersNew.title',
    descriptionKey: 'ui.pageMeta.usersNew.description',
    ability: 'users.create',
  },
  {
    href: '/admin/users/backend',
    labelKey: 'ui.nav.usersBackend',
    titleKey: 'ui.pageMeta.usersBackend.title',
    descriptionKey: 'ui.pageMeta.usersBackend.description',
    ability: 'users.manage',
  },
  {
    href: '/admin/users/customers',
    labelKey: 'ui.nav.usersCustomers',
    titleKey: 'ui.pageMeta.usersCustomers.title',
    descriptionKey: 'ui.pageMeta.usersCustomers.description',
    ability: 'users.manage',
  },
] as const satisfies readonly {
  href: string;
  labelKey: string;
  titleKey?: string;
  descriptionKey?: string;
  ability: Ability;
}[];
