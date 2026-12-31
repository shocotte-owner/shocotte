import type { AdminModuleManifest } from '../types';

/** rbac モジュール manifest（ロール／権限マトリクス。割当はユーザー作成・編集） */
export const rbacManifest: AdminModuleManifest = {
  key: 'rbac',
  navItems: [
    {
      href: '/admin/rbac',
      labelKey: 'ui.nav.rbac',
      roles: ['admin'],
    },
  ],
};
