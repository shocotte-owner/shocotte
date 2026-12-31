/** RBAC 権限マスタ */
export interface RbacPermission {
  id: number;
  slug: string;
  name: string;
  description: string;
  /** サブなら親 Ability slug。親自身・未知 slug は null */
  parentSlug: string | null;
}

/** RBAC ロール */
export interface RbacRole {
  id: number;
  name: string;
  slug: string;
  isBuiltin: boolean;
  canAccessBackend: boolean;
  permissions: RbacPermission[];
}

/** 割当候補ロール（権限は載せない） */
export interface RbacAssignableRole {
  id: number;
  slug: string;
  name: string;
  canAccessBackend: boolean;
  isBuiltin: boolean;
}

/** ユーザーへのロール割当結果 */
export interface RbacUserRoleAssignment {
  userId: number;
  roleId: number;
  role: string;
  roleName: string;
}
