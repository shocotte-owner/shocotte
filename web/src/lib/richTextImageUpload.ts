import {
  MediaDuplicateConflictError,
  uploadMediaFile,
  type MediaDuplicateConflict,
} from '@/lib/adminMediaUpload';
import { insertRichTextImage } from '@/lib/richTextInsertImage';
import type { Editor } from '@tiptap/core';
import type { ChangeEvent } from 'react';

/** RTE 画像 upload の結果 */
export type RichTextImageUploadResult =
  | { status: 'inserted' }
  | { status: 'duplicate'; file: File; conflict: MediaDuplicateConflict }
  | { status: 'skipped' };

/**
 * 画像 File をアップロードし、エディタに挿入する
 */
export async function uploadRichTextImageFile(
  editor: Editor,
  file: File,
): Promise<RichTextImageUploadResult> {
  try {
    const media = await uploadMediaFile(file);
    insertRichTextImage(editor, media.path);
    return { status: 'inserted' };
  } catch (err) {
    if (err instanceof MediaDuplicateConflictError) {
      return {
        status: 'duplicate',
        file,
        conflict: err.conflict,
      };
    }
    throw err;
  }
}

/**
 * TipTap ツールバーから画像をアップロードし、エディタに挿入する
 */
export async function uploadRichTextImageFromFileInput(
  editor: Editor,
  e: ChangeEvent<HTMLInputElement>,
): Promise<RichTextImageUploadResult> {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file || !file.type.startsWith('image/')) {
    return { status: 'skipped' };
  }

  return uploadRichTextImageFile(editor, file);
}

/** 重複解決後に画像を挿入する */
export async function resolveRichTextImageUpload(
  editor: Editor,
  file: File,
  conflict: MediaDuplicateConflict,
  action: 'overwrite' | 'saveAsNew',
): Promise<void> {
  const media = await uploadMediaFile(file, {
    duplicateAction: action,
    overwriteMediaId:
      action === 'overwrite' ? conflict.duplicateOf.id : undefined,
  });
  insertRichTextImage(editor, media.path);
}
