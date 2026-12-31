import {
  clearMediaUploadInput,
  conflictUploadFile,
  resumeMediaUploadAfterResolution,
  runMediaUploadQueue,
  uploadMediaOverwrite,
  uploadMediaSaveAsNew,
} from '@/hooks/adminMediaUploadRunners';
import type { AdminMediaUploadState } from '@/hooks/useAdminMediaUploadState';
import type { ChangeEvent } from 'react';

/** upload アクション生成の依存 */
type UploadActionDeps = AdminMediaUploadState & {
  onUploaded: () => Promise<void>;
  t: (key: string, params?: Record<string, string>) => string;
  parseError: (err: unknown) => {
    banner: string;
    fieldErrors: Record<string, string>;
  };
};

/** メディア upload のイベントハンドラ */
export function createAdminMediaUploadActions(deps: UploadActionDeps) {
  return {
    /** ファイル選択時にキューを開始する */
    async onSelect(e: ChangeEvent<HTMLInputElement>) {
      const selected = e.target.files;
      if (!selected || selected.length === 0) {
        return;
      }
      deps.setUploading(true);
      deps.setBanner(null);
      deps.setFieldErrors({});
      deps.setQueue(null);
      deps.setConflict(null);
      try {
        await runMediaUploadQueue(deps, Array.from(selected), 0);
      } catch (err) {
        const parsed = deps.parseError(err);
        deps.setBanner(parsed.banner);
        deps.setFieldErrors(parsed.fieldErrors);
        await deps.onUploaded();
      } finally {
        deps.setUploading(false);
      }
    },
    /** 重複ダイアログをキャンセルする */
    cancelDuplicate() {
      deps.setQueue(null);
      deps.setConflict(null);
      deps.setProgressLabel(null);
      clearMediaUploadInput(deps.inputRef);
    },
    /** 既存メディアを上書きする */
    resolveOverwrite() {
      const file = conflictUploadFile(deps);
      if (!file || !deps.conflict) {
        return;
      }
      void resumeMediaUploadAfterResolution(deps, () =>
        uploadMediaOverwrite(file, deps.conflict!),
      );
    },
    /** 別ファイルとして保存する */
    resolveSaveAsNew() {
      const file = conflictUploadFile(deps);
      if (!file) {
        return;
      }
      void resumeMediaUploadAfterResolution(deps, () =>
        uploadMediaSaveAsNew(file),
      );
    },
  };
}
