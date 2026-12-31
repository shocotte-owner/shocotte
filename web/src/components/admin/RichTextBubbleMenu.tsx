import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { Editor } from '@tiptap/core';
import { BubbleMenu } from '@tiptap/react/menus';

/** テキスト選択時のフローティング書式メニュー */
export function RichTextBubbleMenu({
  editor,
  onOpenLink,
}: {
  editor: Editor;
  onOpenLink: () => void;
}) {
  const { t } = useAdminI18n();

  return (
    <BubbleMenu
      editor={editor}
      data-testid='rich-text-bubble-menu'
      className='flex items-center gap-1 rounded border border-slate-200 bg-white px-1 py-1 shadow-md'
    >
      <button
        type='button'
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => editor.chain().focus().toggleBold().run()}
        className={`rounded px-2 py-1 text-sm font-bold ${
          editor.isActive('bold')
            ? 'bg-slate-200 text-slate-900'
            : 'text-slate-600 hover:bg-slate-100'
        }`}
        title={t('ui.richText.bold')}
      >
        B
      </button>
      <button
        type='button'
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => editor.chain().focus().toggleItalic().run()}
        className={`rounded px-2 py-1 text-sm italic ${
          editor.isActive('italic')
            ? 'bg-slate-200 text-slate-900'
            : 'text-slate-600 hover:bg-slate-100'
        }`}
        title={t('ui.richText.italic')}
      >
        I
      </button>
      <button
        type='button'
        onMouseDown={(e) => e.preventDefault()}
        onClick={onOpenLink}
        className={`rounded px-2 py-1 text-sm ${
          editor.isActive('link')
            ? 'bg-slate-200 text-slate-900'
            : 'text-slate-600 hover:bg-slate-100'
        }`}
        title={t('ui.richText.link')}
      >
        {t('ui.richText.link')}
      </button>
    </BubbleMenu>
  );
}
