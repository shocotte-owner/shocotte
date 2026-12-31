import type { Ability } from '@/lib/types';

/** EC 管理の横サブナビ／ハブが共有するリンク */
export const EC_ADMIN_LINKS = [
  {
    href: '/admin/ec',
    labelKey: 'ui.nav.ecOverview',
    anyOfAbilities: [
      'ec.settings.manage',
      'ec.catalog.manage',
      'ec.orders.manage',
      'ec.reports.view',
    ],
  },
  {
    href: '/admin/ec/settings',
    labelKey: 'ui.nav.ecSettings',
    titleKey: 'ui.pageMeta.ecSettings.title',
    descriptionKey: 'ui.pageMeta.ecSettings.description',
    ability: 'ec.settings.manage',
  },
  {
    href: '/admin/ec/mail',
    labelKey: 'ui.nav.ecMail',
    titleKey: 'ui.pageMeta.ecMail.title',
    descriptionKey: 'ui.pageMeta.ecMail.description',
    ability: 'ec.settings.manage',
  },
  {
    href: '/admin/ec/products',
    labelKey: 'ui.nav.ecProducts',
    titleKey: 'ui.pageMeta.ecProducts.title',
    descriptionKey: 'ui.pageMeta.ecProducts.description',
    ability: 'ec.catalog.manage',
  },
  {
    href: '/admin/ec/orders',
    labelKey: 'ui.nav.ecOrders',
    titleKey: 'ui.pageMeta.ecOrders.title',
    descriptionKey: 'ui.pageMeta.ecOrders.description',
    ability: 'ec.orders.manage',
  },
  {
    href: '/admin/ec/reports',
    labelKey: 'ui.nav.ecReports',
    titleKey: 'ui.pageMeta.ecReports.title',
    descriptionKey: 'ui.pageMeta.ecReports.description',
    ability: 'ec.reports.view',
  },
] as const satisfies readonly {
  href: string;
  labelKey: string;
  titleKey?: string;
  descriptionKey?: string;
  ability?: Ability;
  anyOfAbilities?: readonly Ability[];
}[];
