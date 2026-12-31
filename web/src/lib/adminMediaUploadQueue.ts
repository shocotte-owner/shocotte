import {
  MediaDuplicateConflictError,
  uploadMediaFile,
} from '@/lib/adminMediaUpload';

/** upload キュー（重複で中断した位置を保持） */
export type UploadQueue = {
  files: File[];
  nextIndex: number;
};

/** キューを index から順に upload。重複時は conflict を返す */
export async function drainMediaUploadQueue(
  files: File[],
  startIndex: number,
  onProgress: (current: number, total: number) => void,
): Promise<
  { ok: true } | { ok: false; queue: UploadQueue; conflict: unknown }
> {
  for (let i = startIndex; i < files.length; i += 1) {
    onProgress(i + 1, files.length);
    try {
      await uploadMediaFile(files[i]);
    } catch (err) {
      if (err instanceof MediaDuplicateConflictError) {
        return {
          ok: false,
          queue: { files, nextIndex: i },
          conflict: err.conflict,
        };
      }
      throw err;
    }
  }
  return { ok: true };
}
