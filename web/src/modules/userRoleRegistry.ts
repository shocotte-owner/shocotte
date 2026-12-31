import { isModuleEnabled } from '@/modules/keys';
import { rbacUserRoleFieldExtension } from '@/modules/rbac/userRoleFieldExtension';
import type { UserRoleFieldExtension } from '@/modules/userRoleField';

/**
 * クライアント専用。ユーザー作成・編集のロール欄合成
 *
 * AdminPanelLayout が import する registry.ts には載せない
 */
const USER_ROLE_FIELD_EXTENSIONS: readonly UserRoleFieldExtension[] = [
  rbacUserRoleFieldExtension,
];

/**
 * 有効モジュールのうち、ロール欄を出す最初の拡張を返す
 */
export function resolveUserRoleFieldExtension(
  enabledModules: readonly string[],
): UserRoleFieldExtension | null {
  return (
    USER_ROLE_FIELD_EXTENSIONS.find((extension) =>
      isModuleEnabled(extension.key, enabledModules),
    ) ?? null
  );
}
