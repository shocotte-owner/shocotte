import type { Editor } from '@tiptap/core';

/** メディア path から TipTap 画像ノードを挿入する */
export function insertRichTextImage(editor: Editor, mediaPath: string): void {
  editor
    .chain()
    .focus()
    .setImage({ src: `/storage/${mediaPath}` })
    .run();
}
