import type { RbacPermission } from '@/modules/rbac/types';

/** 親権限とその直下サブ */
export type RbacPermissionGroup = {
  parent: RbacPermission;
  children: RbacPermission[];
};

/** 権限一覧を親ぶら下がり用にまとめた結果 */
export type RbacPermissionHierarchy = {
  groups: RbacPermissionGroup[];
  orphans: RbacPermission[];
};

/**
 * Wire の parentSlug に従い、親の下にサブをぶら下げる
 *
 * 親（parentSlug が null）の出現順を保つ。サブの親が一覧に無い場合は orphans。
 *
 * @param permissions 権限マスタ（API 一覧順）
 */
export function groupRbacPermissionsByParent(
  permissions: RbacPermission[],
): RbacPermissionHierarchy {
  const bySlug = new Map(
    permissions.map((permission) => [permission.slug, permission]),
  );
  const attachedChildIds = new Set<number>();
  const groups: RbacPermissionGroup[] = [];

  for (const permission of permissions) {
    if (permission.parentSlug !== null) {
      continue;
    }

    const children = permissions.filter(
      (candidate) => candidate.parentSlug === permission.slug,
    );
    for (const child of children) {
      attachedChildIds.add(child.id);
    }
    groups.push({ parent: permission, children });
  }

  const orphans = permissions.filter((permission) => {
    if (permission.parentSlug === null) {
      return false;
    }
    if (attachedChildIds.has(permission.id)) {
      return false;
    }

    return !bySlug.has(permission.parentSlug);
  });

  return { groups, orphans };
}
