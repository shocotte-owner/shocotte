import { MediaDuplicateDialog } from '@/components/admin/MediaDuplicateDialog';
import { MediaPickerModal } from '@/components/admin/MediaPickerModal';
import { RichTextEmbedDialog } from '@/components/admin/RichTextEmbedDialog';
import { RichTextImageCropDialog } from '@/components/admin/RichTextImageCropDialog';
import { RichTextToolbarButtons } from '@/components/admin/RichTextToolbarButtons';
import type { useRichTextToolbarState } from '@/components/admin/useRichTextToolbarState';
import { PromptDialog } from '@/components/PromptDialog';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { Editor } from '@tiptap/core';

/** ツールバー state の型 */
export type RichTextToolbarState = ReturnType<typeof useRichTextToolbarState>;

/** リンク・メディア・embed・crop 付き TipTap ツールバー */
export function RichTextEditorToolbar({
  editor,
  isHtmlMode,
  onToggleHtmlMode,
  toolbar,
}: {
  editor: Editor;
  isHtmlMode: boolean;
  onToggleHtmlMode: () => void;
  toolbar: RichTextToolbarState;
}) {
  const { t } = useAdminI18n();

  return (
    <>
      <RichTextToolbarButtons
        editor={editor}
        isHtmlMode={isHtmlMode}
        imageInputRef={toolbar.imageInputRef}
        onToggleHtmlMode={onToggleHtmlMode}
        onOpenLink={toolbar.openLinkDialog}
        onOpenMediaLibrary={() => toolbar.setMediaOpen(true)}
        onOpenEmbed={() => {
          toolbar.setEmbedValue('https://');
          toolbar.setEmbedError(null);
          toolbar.setEmbedOpen(true);
        }}
        onImageFileChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) {
            toolbar.onImageFileSelected(file);
          }
        }}
      />
      <PromptDialog
        open={toolbar.linkOpen}
        title={t('ui.richText.linkTitle')}
        label={t('ui.richText.linkUrlLabel')}
        initialValue={toolbar.linkInitial}
        placeholder='https://'
        confirmLabel={t('ui.confirm.execute')}
        cancelLabel={t('ui.confirm.cancel')}
        onConfirm={toolbar.confirmLink}
        onCancel={() => toolbar.setLinkOpen(false)}
      />
      <RichTextEmbedDialog
        open={toolbar.embedOpen}
        editor={editor}
        value={toolbar.embedValue}
        error={toolbar.embedError}
        onValueChange={toolbar.setEmbedValue}
        onErrorChange={toolbar.setEmbedError}
        onClose={() => {
          toolbar.setEmbedOpen(false);
          toolbar.setEmbedValue('https://');
          toolbar.setEmbedError(null);
        }}
      />
      <MediaPickerModal
        open={toolbar.mediaOpen}
        onSelect={toolbar.selectMedia}
        onClose={() => toolbar.setMediaOpen(false)}
      />
      <RichTextImageCropDialog
        open={toolbar.cropPending !== null}
        imageSrc={toolbar.cropPending?.previewUrl ?? null}
        fileName={toolbar.cropPending?.file.name ?? 'image.png'}
        mimeType={toolbar.cropPending?.file.type ?? 'image/png'}
        busy={toolbar.cropBusy}
        onConfirm={(file) => void toolbar.confirmCrop(file)}
        onCancel={toolbar.cancelCrop}
      />
      <MediaDuplicateDialog
        conflict={toolbar.rteDuplicate?.conflict ?? null}
        busy={toolbar.duplicateBusy}
        onOverwrite={() => void toolbar.finishRteDuplicate('overwrite')}
        onSaveAsNew={() => void toolbar.finishRteDuplicate('saveAsNew')}
        onCancel={() => toolbar.setRteDuplicate(null)}
      />
    </>
  );
}
