/** オプションモジュールキー（Core の Modules と一致） */
export type ModuleKey = 'rbac' | 'ec';

/**
 * 指定モジュールが有効か
 */
export function isModuleEnabled(
  key: ModuleKey,
  modules: readonly string[],
): boolean {
  return modules.includes(key);
}
