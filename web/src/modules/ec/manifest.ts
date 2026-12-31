import type { AdminModuleManifest } from '../types';

/** ec モジュール manifest（管理サイドバーは EC 1 本。子は横サブナビ） */
export const ecManifest: AdminModuleManifest = {
  key: 'ec',
  navItems: [
    {
      href: '/admin/ec',
      labelKey: 'ui.nav.ec',
      anyOfAbilities: [
        'ec.settings.manage',
        'ec.catalog.manage',
        'ec.orders.manage',
        'ec.reports.view',
      ],
    },
  ],
};
