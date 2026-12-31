import { storeAdminFlash } from '@/lib/adminFlash';
import { uploadAdminModuleArchive } from '@/lib/adminModules';
import type { AdminModuleWire } from '@/lib/types';

/**
 * モジュール zip を upload し、成功 flash と install 確認へ進む
 *
 * @param options.file 選択された zip
 * @param options.t 翻訳
 * @param options.applyModule 一覧行へ反映
 * @param options.requestInstallAfterUpload install 確認ダイアログを開く
 */
export async function runAdminModuleUpload(options: {
  file: File;
  t: (key: string) => string;
  applyModule: (entry: AdminModuleWire) => void;
  requestInstallAfterUpload: (key: string) => void;
}): Promise<void> {
  const entry = await uploadAdminModuleArchive(options.file);
  options.applyModule(entry);
  storeAdminFlash(options.t('ui.flash.moduleArchiveUploaded'));
  options.requestInstallAfterUpload(entry.key);
}
