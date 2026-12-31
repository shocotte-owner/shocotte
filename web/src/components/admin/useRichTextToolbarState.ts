import type { MediaItemRow } from '@/components/admin/AdminMediaGrid';
import {
  finishRichTextDuplicateUpload,
  useRichTextCropState,
} from '@/components/admin/useRichTextCropState';
import type { MediaDuplicateConflict } from '@/lib/adminMediaUpload';
import { insertRichTextMedia } from '@/lib/richTextInsertMedia';
import type { Editor } from '@tiptap/core';
import { useCallback, useRef, useState } from 'react';

/** RTE 重複 upload 待ち */
type RteDuplicatePending = {
  file: File;
  conflict: MediaDuplicateConflict;
};

/** ツールバー・ダイアログの状態（リンク / embed / crop / 重複） */
export function useRichTextToolbarState(editor: Editor) {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkInitial, setLinkInitial] = useState('https://');
  const [embedOpen, setEmbedOpen] = useState(false);
  const [embedValue, setEmbedValue] = useState('https://');
  const [embedError, setEmbedError] = useState<string | null>(null);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [rteDuplicate, setRteDuplicate] = useState<RteDuplicatePending | null>(
    null,
  );
  const [duplicateBusy, setDuplicateBusy] = useState(false);

  const onDuplicate = useCallback(
    (
      file: File,
      result: { status: 'duplicate'; conflict: MediaDuplicateConflict },
    ) => {
      setRteDuplicate({ file, conflict: result.conflict });
    },
    [],
  );

  const crop = useRichTextCropState(editor, onDuplicate);

  const openLinkDialog = useCallback(() => {
    const previous = editor.getAttributes('link').href as string | undefined;
    setLinkInitial(previous ?? 'https://');
    setLinkOpen(true);
  }, [editor]);

  /** リンク URL を確定 */
  const confirmLink = useCallback(
    (url: string) => {
      setLinkOpen(false);
      if (url === '') {
        editor.chain().focus().extendMarkRange('link').unsetLink().run();
        return;
      }
      editor
        .chain()
        .focus()
        .extendMarkRange('link')
        .setLink({ href: url })
        .run();
    },
    [editor],
  );

  /** ライブラリからメディアを挿入（画像 / 動画 / PDF 等） */
  const selectMedia = useCallback(
    (item: MediaItemRow) => {
      insertRichTextMedia(editor, item);
      setMediaOpen(false);
    },
    [editor],
  );

  /** RTE 重複解決 */
  const finishRteDuplicate = useCallback(
    async (action: 'overwrite' | 'saveAsNew') => {
      if (!rteDuplicate) {
        return;
      }
      setDuplicateBusy(true);
      try {
        await finishRichTextDuplicateUpload(
          editor,
          rteDuplicate.file,
          rteDuplicate.conflict,
          action,
        );
        setRteDuplicate(null);
      } finally {
        setDuplicateBusy(false);
      }
    },
    [editor, rteDuplicate],
  );

  return {
    imageInputRef,
    linkOpen,
    setLinkOpen,
    linkInitial,
    embedOpen,
    setEmbedOpen,
    embedValue,
    setEmbedValue,
    embedError,
    setEmbedError,
    mediaOpen,
    setMediaOpen,
    cropPending: crop.cropPending,
    cropBusy: crop.cropBusy,
    rteDuplicate,
    duplicateBusy,
    openLinkDialog,
    confirmLink,
    selectMedia,
    confirmCrop: crop.confirmCrop,
    cancelCrop: crop.cancelCrop,
    onImageFileSelected: crop.onImageFileSelected,
    finishRteDuplicate,
    setRteDuplicate,
  };
}
