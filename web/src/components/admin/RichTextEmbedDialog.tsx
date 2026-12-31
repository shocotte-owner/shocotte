import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useModalA11y } from '@/hooks/useModalA11y';
import { isRichTextYoutubeUrl } from '@/lib/richTextYoutube';
import type { Editor } from '@tiptap/core';
import { useId, useRef, type RefObject } from 'react';

/** YouTube URL 入力フォーム */
function EmbedUrlForm({
  inputId,
  inputRef,
  value,
  error,
  onChange,
  onConfirm,
}: {
  inputId: string;
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  error: string | null;
  onChange: (value: string) => void;
  onConfirm: () => void;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='mt-4'>
      <label htmlFor={inputId} className='text-sm font-medium text-slate-700'>
        {t('ui.richText.embedUrlLabel')}
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type='url'
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder='https://www.youtube.com/watch?v=...'
        className='mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm'
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onConfirm();
          }
        }}
      />
      {error ? (
        <p className='mt-2 text-sm text-red-600' role='alert'>
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** YouTube embed URL 入力ダイアログ */
export function RichTextEmbedDialog({
  open,
  editor,
  value,
  error,
  onValueChange,
  onErrorChange,
  onClose,
}: {
  open: boolean;
  editor: Editor;
  value: string;
  error: string | null;
  onValueChange: (value: string) => void;
  onErrorChange: (error: string | null) => void;
  onClose: () => void;
}) {
  const { t } = useAdminI18n();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelRef = useModalA11y(open, onClose, false, inputRef);

  /** URL を検証して YouTube ノードを挿入 */
  function confirm() {
    const trimmed = value.trim();
    if (!isRichTextYoutubeUrl(trimmed)) {
      onErrorChange(t('ui.richText.embedInvalid'));
      return;
    }

    editor.commands.setYoutubeVideo({ src: trimmed });
    onClose();
  }

  if (!open) {
    return null;
  }

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4'
      role='presentation'
      onClick={onClose}
    >
      <div
        role='dialog'
        aria-modal='true'
        aria-labelledby={`${inputId}-title`}
        className='w-full max-w-md rounded-lg bg-white p-6 shadow-lg'
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id={`${inputId}-title`} className='text-lg font-bold'>
          {t('ui.richText.embedTitle')}
        </h2>
        <EmbedUrlForm
          inputId={inputId}
          inputRef={inputRef}
          value={value}
          error={error}
          onChange={(next) => {
            onValueChange(next);
            onErrorChange(null);
          }}
          onConfirm={confirm}
        />
        <div className='mt-6 flex justify-end gap-2'>
          <button
            ref={cancelRef}
            type='button'
            onClick={onClose}
            className='rounded border px-4 py-2 text-sm'
          >
            {t('ui.confirm.cancel')}
          </button>
          <button
            type='button'
            onClick={confirm}
            className='rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700'
          >
            {t('ui.confirm.execute')}
          </button>
        </div>
      </div>
    </div>
  );
}
