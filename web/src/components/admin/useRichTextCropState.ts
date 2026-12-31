import {
  resolveRichTextImageUpload,
  uploadRichTextImageFile,
  type RichTextImageUploadResult,
} from '@/lib/richTextImageUpload';
import type { Editor } from '@tiptap/core';
import { useCallback, useEffect, useState } from 'react';

/** crop 待ちファイル */
export type CropPending = {
  file: File;
  previewUrl: string;
};

/** 画像 crop と upload の状態 */
export function useRichTextCropState(
  editor: Editor,
  onDuplicate: (
    file: File,
    result: Extract<RichTextImageUploadResult, { status: 'duplicate' }>,
  ) => void,
) {
  const [cropPending, setCropPending] = useState<CropPending | null>(null);
  const [cropBusy, setCropBusy] = useState(false);

  useEffect(() => {
    return () => {
      if (cropPending?.previewUrl) {
        URL.revokeObjectURL(cropPending.previewUrl);
      }
    };
  }, [cropPending]);

  const clearCropPreview = useCallback((pending: CropPending | null) => {
    if (pending?.previewUrl) {
      URL.revokeObjectURL(pending.previewUrl);
    }
  }, []);

  const onImageFileSelected = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      return;
    }

    setCropPending({
      file,
      previewUrl: URL.createObjectURL(file),
    });
  }, []);

  const cancelCrop = useCallback(() => {
    setCropPending((pending) => {
      clearCropPreview(pending);
      return null;
    });
  }, [clearCropPreview]);

  const confirmCrop = useCallback(
    async (file: File) => {
      setCropBusy(true);
      try {
        const result = await uploadRichTextImageFile(editor, file);
        setCropPending((pending) => {
          clearCropPreview(pending);
          return null;
        });
        if (result.status === 'duplicate') {
          onDuplicate(file, result);
        }
      } finally {
        setCropBusy(false);
      }
    },
    [clearCropPreview, editor, onDuplicate],
  );

  return {
    cropPending,
    cropBusy,
    onImageFileSelected,
    cancelCrop,
    confirmCrop,
  };
}

/** RTE 重複解決後の upload */
export async function finishRichTextDuplicateUpload(
  editor: Editor,
  file: File,
  conflict: Extract<
    RichTextImageUploadResult,
    { status: 'duplicate' }
  >['conflict'],
  action: 'overwrite' | 'saveAsNew',
): Promise<void> {
  await resolveRichTextImageUpload(editor, file, conflict, action);
}
