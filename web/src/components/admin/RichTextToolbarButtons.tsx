import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { Editor } from '@tiptap/core';
import type { ChangeEvent, RefObject } from 'react';

/** ツールバーボタンのプロパティ */
type ToolbarButtonProps = {
  label: string;
  active?: boolean;
  disabled?: boolean;
  testId?: string;
  onClick: () => void;
};

/** 書式適用用のツールバーボタン */
function ToolbarButton({
  label,
  active = false,
  disabled = false,
  testId,
  onClick,
}: ToolbarButtonProps) {
  return (
    <button
      type='button'
      disabled={disabled}
      data-testid={testId}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`rounded px-2 py-1 text-sm ${
        disabled
          ? 'cursor-not-allowed text-slate-400'
          : active
            ? 'bg-slate-200 text-slate-900'
            : 'text-slate-600 hover:bg-slate-100'
      }`}
      title={label}
    >
      {label}
    </button>
  );
}

/** TipTap ツールバーのボタン行 */
export function RichTextToolbarButtons({
  editor,
  isHtmlMode,
  imageInputRef,
  onToggleHtmlMode,
  onOpenLink,
  onOpenMediaLibrary,
  onOpenEmbed,
  onImageFileChange,
}: {
  editor: Editor;
  isHtmlMode: boolean;
  imageInputRef: RefObject<HTMLInputElement | null>;
  onToggleHtmlMode: () => void;
  onOpenLink: () => void;
  onOpenMediaLibrary: () => void;
  onOpenEmbed: () => void;
  onImageFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 px-2 py-1'>
      <input
        ref={imageInputRef}
        type='file'
        accept='image/*'
        className='hidden'
        onChange={onImageFileChange}
      />
      <ToolbarButton
        label='B'
        active={editor.isActive('bold')}
        disabled={isHtmlMode}
        onClick={() => editor.chain().focus().toggleBold().run()}
      />
      <ToolbarButton
        label='I'
        active={editor.isActive('italic')}
        disabled={isHtmlMode}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      />
      <ToolbarButton
        label='H2'
        active={editor.isActive('heading', { level: 2 })}
        disabled={isHtmlMode}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
      />
      <ToolbarButton
        label={t('ui.richText.list')}
        active={editor.isActive('bulletList')}
        disabled={isHtmlMode}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      />
      <ToolbarButton
        label={t('ui.richText.link')}
        active={editor.isActive('link')}
        disabled={isHtmlMode}
        testId='rich-text-link-button'
        onClick={onOpenLink}
      />
      <ToolbarButton
        label={t('ui.richText.image')}
        disabled={isHtmlMode}
        onClick={() => imageInputRef.current?.click()}
      />
      <ToolbarButton
        label={t('ui.richText.mediaLibrary')}
        disabled={isHtmlMode}
        testId='rich-text-media-library-button'
        onClick={onOpenMediaLibrary}
      />
      <ToolbarButton
        label={t('ui.richText.embed')}
        disabled={isHtmlMode}
        testId='rich-text-embed-button'
        onClick={onOpenEmbed}
      />
      <ToolbarButton
        label={isHtmlMode ? t('ui.richText.visual') : t('ui.richText.html')}
        onClick={onToggleHtmlMode}
      />
    </div>
  );
}
