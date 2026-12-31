import type { RbacRole } from '@/modules/rbac/types';

/** 会員ロールは RBAC 管理 UI の対象外 */
export function isRbacCustomerRole(role: Pick<RbacRole, 'slug'>): boolean {
  return role.slug === 'customer';
}

/** 一覧・編集に出すロール（customer 以外） */
export function isRbacUiRole(role: Pick<RbacRole, 'slug'>): boolean {
  return !isRbacCustomerRole(role);
}

/**
 * 権限チェックを編集できるか
 *
 * admin は読取専用。customer は UI に出さない前提でも拒否する
 */
export function canEditRbacPermissions(role: Pick<RbacRole, 'slug'>): boolean {
  return role.slug !== 'admin' && role.slug !== 'customer';
}

/**
 * 表示名を編集できるか
 *
 * customer 以外（admin / editor / カスタム）
 */
export function canEditRbacName(role: Pick<RbacRole, 'slug'>): boolean {
  return !isRbacCustomerRole(role);
}

/**
 * カスタムロールだけ削除 UI を出す
 *
 * builtin（admin / editor / customer）は不可
 */
export function canDeleteRbacRole(
  role: Pick<RbacRole, 'isBuiltin' | 'slug'>,
): boolean {
  return !role.isBuiltin && !isRbacCustomerRole(role);
}
