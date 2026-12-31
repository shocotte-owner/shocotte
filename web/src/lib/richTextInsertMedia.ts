import type { MediaItemRow } from '@/components/admin/AdminMediaGrid';
import {
  adminMediaPublicUrl,
  isAdminMediaImage,
  isAdminMediaVideo,
} from '@/lib/adminMediaHelpers';
import type { Editor } from '@tiptap/core';

/** メディア 1 件を MIME に応じて本文へ挿入する */
export function insertRichTextMedia(editor: Editor, item: MediaItemRow): void {
  const url = adminMediaPublicUrl(item.path);
  const mime = item.mimeType.trim().toLowerCase();

  if (isAdminMediaImage(mime)) {
    editor.chain().focus().setImage({ src: url, alt: item.originalName }).run();
    return;
  }

  if (isAdminMediaVideo(mime)) {
    editor
      .chain()
      .focus()
      .insertContent({
        type: 'videoFile',
        attrs: { src: url, title: item.originalName },
      })
      .run();
    return;
  }

  editor
    .chain()
    .focus()
    .insertContent({
      type: 'paragraph',
      content: [
        {
          type: 'text',
          marks: [
            {
              type: 'link',
              attrs: {
                href: url,
                target: '_blank',
                rel: 'noopener noreferrer',
              },
            },
          ],
          text: item.originalName,
        },
      ],
    })
    .run();
}
