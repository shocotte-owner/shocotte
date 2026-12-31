import { AssignableUserRoleField } from '@/components/admin/AssignableUserRoleField';
import type { UserRoleFieldExtension } from '@/modules/userRoleField';

/** rbac 有効時のユーザー作成・編集ロール欄 */
export const rbacUserRoleFieldExtension: UserRoleFieldExtension = {
  key: 'rbac',
  Field: AssignableUserRoleField,
};
