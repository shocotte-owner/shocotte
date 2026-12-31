import { RichTextBubbleMenu } from '@/components/admin/RichTextBubbleMenu';
import { RichTextEditorToolbar } from '@/components/admin/RichTextEditorToolbar';
import { useRichTextToolbarState } from '@/components/admin/useRichTextToolbarState';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { multilineFieldClass } from '@/lib/multilineFieldClass';
import type { Editor } from '@tiptap/core';
import { EditorContent } from '@tiptap/react';

/**
 * TipTap ビジュアル / HTML 編集ペイン
 */
export function RichTextEditorPane({
  editor,
  isHtmlMode,
  htmlContent,
  minHeight,
  onHtmlChange,
  onToggleHtmlMode,
}: {
  editor: Editor;
  isHtmlMode: boolean;
  htmlContent: string;
  minHeight: string;
  onHtmlChange: (html: string) => void;
  onToggleHtmlMode: () => void;
}) {
  const { t } = useAdminI18n();
  const toolbar = useRichTextToolbarState(editor);

  return (
    <>
      <RichTextEditorToolbar
        editor={editor}
        isHtmlMode={isHtmlMode}
        onToggleHtmlMode={onToggleHtmlMode}
        toolbar={toolbar}
      />
      {isHtmlMode ? (
        <textarea
          value={htmlContent}
          onChange={(e) => onHtmlChange(e.target.value)}
          className={`${multilineFieldClass} w-full border-0 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:ring-0`}
          style={{
            minHeight: `calc(${minHeight} - 2.5rem)`,
            maxHeight: 'min(32rem, 70vh)',
          }}
          spellCheck={false}
          placeholder={t('ui.richText.htmlPlaceholder')}
        />
      ) : (
        <div className='rich-text-editor-content'>
          <RichTextBubbleMenu
            editor={editor}
            onOpenLink={toolbar.openLinkDialog}
          />
          <EditorContent editor={editor} />
        </div>
      )}
    </>
  );
}
