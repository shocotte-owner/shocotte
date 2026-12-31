import { RichTextVideoFile } from '@/components/admin/richTextVideoFileExtension';
import { normalizeEscapedHtmlSource } from '@/lib/html/sanitize.shared';
import { multilineFieldClass } from '@/lib/multilineFieldClass';
import Image from '@tiptap/extension-image';
import LinkExtension from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import Youtube from '@tiptap/extension-youtube';
import { useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect, useRef, useState } from 'react';

/**
 * TipTap エディタの状態（HTML 同期・HTML モード切替）
 */
export function useRichTextEditorState({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder: string;
}) {
  const isInternalUpdate = useRef(false);
  const [isHtmlMode, setIsHtmlMode] = useState(false);
  const [htmlContent, setHtmlContent] = useState('');

  const editor = useEditor(
    {
      extensions: [
        StarterKit.configure({ link: false }),
        Image.configure({
          inline: false,
          allowBase64: false,
          HTMLAttributes: { class: 'max-w-full h-auto rounded' },
        }),
        LinkExtension.configure({
          openOnClick: false,
          HTMLAttributes: {
            class: 'text-blue-600 underline hover:text-blue-800',
          },
        }),
        Youtube.configure({
          controls: false,
          nocookie: true,
          HTMLAttributes: {
            class: 'rich-text-youtube-embed',
          },
        }),
        RichTextVideoFile,
        Placeholder.configure({ placeholder }),
      ],
      content: normalizeEscapedHtmlSource(value || ''),
      immediatelyRender: false,
      editorProps: {
        attributes: {
          class: `${multilineFieldClass} px-3 py-2 text-sm outline-none prose prose-sm max-w-none`,
        },
      },
      /** エディタ内容の変更を親へ通知する */
      onUpdate: ({ editor: nextEditor }) => {
        isInternalUpdate.current = true;
        onChange(nextEditor.getHTML());
      },
    },
    [placeholder],
  );

  useEffect(() => {
    if (!editor || editor.isDestroyed || isHtmlMode) {
      return;
    }
    if (isInternalUpdate.current) {
      isInternalUpdate.current = false;
      return;
    }
    const normalized = normalizeEscapedHtmlSource(value || '<p></p>');
    if (editor.getHTML() !== normalized) {
      editor.commands.setContent(normalized, { emitUpdate: false });
    }
  }, [editor, value, isHtmlMode]);

  useEffect(() => {
    if (isHtmlMode) {
      setHtmlContent(normalizeEscapedHtmlSource(value || ''));
    }
  }, [isHtmlMode, value]);

  /** ビジュアル編集とHTML直接編集を切り替える */
  function toggleHtmlMode() {
    if (!editor || editor.isDestroyed) {
      return;
    }
    if (isHtmlMode) {
      const html = normalizeEscapedHtmlSource(htmlContent.trim() || '<p></p>');
      editor.commands.setContent(html, { emitUpdate: false });
      onChange(html);
      setIsHtmlMode(false);
      return;
    }
    setHtmlContent(editor.getHTML());
    setIsHtmlMode(true);
  }

  return {
    editor,
    isHtmlMode,
    htmlContent,
    setHtmlContent,
    toggleHtmlMode,
  };
}
