import { storeAdminFlash } from '@/lib/adminFlash';
import { apiMutate } from '@/lib/browserClient';
import type { RbacRole } from '@/modules/rbac/types';

/** 表示名保存の API 呼び出し */
export async function saveRbacRoleName(
  roleId: number,
  name: string,
  flash: string,
): Promise<void> {
  await apiMutate('PUT', `/admin/rbac/roles/${roleId}`, { name });
  storeAdminFlash(flash);
}

/** 権限 sync の API 呼び出し */
export async function syncRbacRolePermissions(
  role: RbacRole,
  permId: number,
  flash: string,
): Promise<void> {
  const owned = role.permissions.some((p) => p.id === permId);
  const next = owned
    ? role.permissions.filter((p) => p.id !== permId).map((p) => p.id)
    : [...role.permissions.map((p) => p.id), permId];

  await apiMutate('PUT', `/admin/rbac/roles/${role.id}`, {
    permissionIds: next,
  });
  storeAdminFlash(flash);
}

/** カスタムロール作成 */
export async function createRbacRole(
  payload: {
    name: string;
    permissionIds: number[];
  },
  flash: string,
): Promise<void> {
  await apiMutate('POST', '/admin/rbac/roles', payload);
  storeAdminFlash(flash);
}

/** カスタムロール削除 */
export async function deleteRbacRole(
  roleId: number,
  flash: string,
): Promise<void> {
  await apiMutate('DELETE', `/admin/rbac/roles/${roleId}`);
  storeAdminFlash(flash);
}
