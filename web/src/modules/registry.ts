import { CORE_ADMIN_NAV, type AdminNavItem } from '@/components/admin/adminNav';
import type { Ability, RoleSlug } from '@/lib/types';
import { isModuleEnabled } from '@/modules/keys';
import { ecManifest } from './ec/manifest';
import { rbacManifest } from './rbac/manifest';
import type { AdminModuleManifest } from './types';

/** 登録済みモジュール manifest（管理 nav merge 対象。公開 siteFrame は載せない） */
const MODULE_MANIFESTS: AdminModuleManifest[] = [rbacManifest, ecManifest];

/**
 * コア nav + 有効モジュール nav を合成し ability / role で filter する
 */
export function buildAdminNav(
  enabledModules: readonly string[],
  abilities: readonly Ability[],
  role?: RoleSlug | null,
  isAdminRole?: boolean,
): AdminNavItem[] {
  const adminRole = isAdminRole ?? role === 'admin';
  const moduleNav = MODULE_MANIFESTS.flatMap((manifest) =>
    isModuleEnabled(manifest.key, enabledModules)
      ? (manifest.navItems ?? [])
      : [],
  );
  const merged = [...CORE_ADMIN_NAV, ...moduleNav];

  return merged.filter((item) => {
    if (item.ability !== undefined && !abilities.includes(item.ability)) {
      return false;
    }

    if (
      item.anyOfAbilities !== undefined &&
      !item.anyOfAbilities.some((ability) => abilities.includes(ability))
    ) {
      return false;
    }

    if (item.roles !== undefined) {
      const matchesRole = item.roles.some((required) =>
        required === 'admin' ? adminRole : role === required,
      );
      if (!matchesRole) {
        return false;
      }
    }

    return true;
  });
}
