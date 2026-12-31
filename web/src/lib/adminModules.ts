import { apiGet, apiMutate, uploadFile } from '@/lib/browserClient';
import type { AdminModuleWire } from '@/lib/types';

/** GET /api/admin/modules のレスポンス */
interface AdminModulesListResponse {
  modules: AdminModuleWire[];
}

/** モジュール操作 API のレスポンス */
interface AdminModuleMutationResponse {
  module: AdminModuleWire;
}

/** 管理モジュール一覧を取得する */
export async function fetchAdminModules(): Promise<AdminModuleWire[]> {
  const res = await apiGet<AdminModulesListResponse>('/admin/modules');

  return res.modules;
}

/** モジュール zip をアップロードする */
export async function uploadAdminModuleArchive(
  file: File,
): Promise<AdminModuleWire> {
  const res = await uploadFile<AdminModuleMutationResponse>(
    '/admin/modules/upload',
    'file',
    file,
  );

  return res!.module;
}

/** モジュールをインストールする */
export async function installAdminModule(
  key: string,
): Promise<AdminModuleWire> {
  const res = await apiMutate<AdminModuleMutationResponse>(
    'POST',
    `/admin/modules/${key}/install`,
  );

  return res!.module;
}

/** モジュールを有効化する */
export async function enableAdminModule(key: string): Promise<AdminModuleWire> {
  const res = await apiMutate<AdminModuleMutationResponse>(
    'POST',
    `/admin/modules/${key}/enable`,
  );

  return res!.module;
}

/** モジュールを無効化する */
export async function disableAdminModule(
  key: string,
): Promise<AdminModuleWire> {
  const res = await apiMutate<AdminModuleMutationResponse>(
    'POST',
    `/admin/modules/${key}/disable`,
  );

  return res!.module;
}

/** モジュールをアンインストールする */
export async function uninstallAdminModule(
  key: string,
): Promise<AdminModuleWire> {
  const res = await apiMutate<AdminModuleMutationResponse>(
    'POST',
    `/admin/modules/${key}/uninstall`,
  );

  return res!.module;
}

/** 一覧内のモジュール行を更新または追加する */
export function upsertAdminModuleRow(
  rows: AdminModuleWire[],
  entry: AdminModuleWire,
): AdminModuleWire[] {
  const index = rows.findIndex((row) => row.key === entry.key);

  if (index === -1) {
    return [...rows, entry].sort((a, b) => a.key.localeCompare(b.key));
  }

  return rows.map((row, i) => (i === index ? entry : row));
}
