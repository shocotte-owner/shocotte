import type { AdminMediaUploadState } from '@/hooks/useAdminMediaUploadState';
import { storeAdminFlash } from '@/lib/adminFlash';
import {
  MediaDuplicateConflictError,
  uploadMediaFile,
  type MediaDuplicateConflict,
} from '@/lib/adminMediaUpload';
import { drainMediaUploadQueue } from '@/lib/adminMediaUploadQueue';

/** キュー完了・再開で共有する依存 */
type RunnerDeps = Pick<
  AdminMediaUploadState,
  | 'inputRef'
  | 'setQueue'
  | 'setConflict'
  | 'setProgressLabel'
  | 'setUploading'
  | 'setDialogBusy'
  | 'setBanner'
  | 'setFieldErrors'
  | 'queue'
> & {
  onUploaded: () => Promise<void>;
  t: (key: string, params?: Record<string, string>) => string;
  parseError: (err: unknown) => {
    banner: string;
    fieldErrors: Record<string, string>;
  };
};

/** upload 進捗ラベルを組み立てる */
export function formatMediaUploadProgress(
  t: RunnerDeps['t'],
  current: number,
  total: number,
): string {
  return t('ui.media.uploadProgress')
    .replace('{current}', String(current))
    .replace('{total}', String(total));
}

/** file input をリセットする */
export function clearMediaUploadInput(
  inputRef: AdminMediaUploadState['inputRef'],
): void {
  if (inputRef.current) {
    inputRef.current.value = '';
  }
}

/** キュー完了後の後処理 */
export async function finishMediaUploadQueue(deps: RunnerDeps): Promise<void> {
  clearMediaUploadInput(deps.inputRef);
  deps.setQueue(null);
  deps.setConflict(null);
  deps.setProgressLabel(null);
  storeAdminFlash(deps.t('ui.flash.mediaUploaded'));
  await deps.onUploaded();
}

/** キューを index から drain する */
export async function runMediaUploadQueue(
  deps: RunnerDeps,
  files: File[],
  startIndex: number,
): Promise<void> {
  const result = await drainMediaUploadQueue(
    files,
    startIndex,
    (current, total) => {
      deps.setProgressLabel(formatMediaUploadProgress(deps.t, current, total));
    },
  );
  if (result.ok) {
    await finishMediaUploadQueue(deps);
    return;
  }
  deps.setQueue(result.queue);
  deps.setConflict(result.conflict as MediaDuplicateConflict);
}

/** 重複解決後にキューを再開する */
export async function resumeMediaUploadAfterResolution(
  deps: RunnerDeps,
  upload: () => Promise<void>,
): Promise<void> {
  if (!deps.queue) {
    return;
  }
  deps.setDialogBusy(true);
  const { files, nextIndex } = deps.queue;
  try {
    await upload();
    deps.setConflict(null);
    deps.setUploading(true);
    await runMediaUploadQueue(deps, files, nextIndex + 1);
  } catch (err) {
    if (err instanceof MediaDuplicateConflictError) {
      deps.setConflict(err.conflict);
      return;
    }
    const parsed = deps.parseError(err);
    deps.setBanner(parsed.banner);
    deps.setFieldErrors(parsed.fieldErrors);
    await deps.onUploaded();
    deps.setQueue(null);
    deps.setConflict(null);
  } finally {
    deps.setDialogBusy(false);
    deps.setUploading(false);
  }
}

/** 重複ダイアログで処理中のファイル */
export function conflictUploadFile(deps: RunnerDeps): File | null {
  if (!deps.queue || deps.queue.nextIndex >= deps.queue.files.length) {
    return null;
  }
  return deps.queue.files[deps.queue.nextIndex];
}

/** 上書き upload を実行する */
export async function uploadMediaOverwrite(
  file: File,
  conflict: MediaDuplicateConflict,
): Promise<void> {
  await uploadMediaFile(file, {
    duplicateAction: 'overwrite',
    overwriteMediaId: conflict.duplicateOf.id,
  });
}

/** 別ファイルとして upload する */
export async function uploadMediaSaveAsNew(file: File): Promise<void> {
  await uploadMediaFile(file, { duplicateAction: 'saveAsNew' });
}
