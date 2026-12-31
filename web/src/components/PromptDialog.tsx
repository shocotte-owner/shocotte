import { useEffect, useId, useRef, useState } from 'react';

/** 入力フィールド */
function PromptDialogField({
  inputId,
  label,
  value,
  placeholder,
  onChange,
  onConfirm,
}: {
  inputId: string;
  label: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
  onConfirm: (value: string) => void;
}) {
  return (
    <div className='mt-4'>
      <label htmlFor={inputId} className='text-sm font-medium text-slate-700'>
        {label}
      </label>
      <input
        id={inputId}
        type='url'
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className='mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm'
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onConfirm(value.trim());
          }
        }}
      />
    </div>
  );
}

/** ダイアログのボタン行 */
function PromptDialogActions({
  cancelRef,
  cancelLabel,
  confirmLabel,
  onCancel,
  onConfirm,
}: {
  cancelRef: React.RefObject<HTMLButtonElement | null>;
  cancelLabel: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className='mt-6 flex justify-end gap-2'>
      <button
        ref={cancelRef}
        type='button'
        onClick={onCancel}
        className='rounded border px-4 py-2 text-sm'
      >
        {cancelLabel}
      </button>
      <button
        type='button'
        onClick={onConfirm}
        className='rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700'
      >
        {confirmLabel}
      </button>
    </div>
  );
}

/** テキスト入力付きモーダル（リンク URL 等） */
export function PromptDialog({
  open,
  title,
  label,
  initialValue = '',
  placeholder,
  confirmLabel = 'OK',
  cancelLabel = 'キャンセル',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  label: string;
  initialValue?: string;
  placeholder?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: (value: string) => void;
  onCancel: () => void;
}) {
  const inputId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<Element | null>(null);
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    if (open) {
      setValue(initialValue);
    }
  }, [open, initialValue]);

  useEffect(() => {
    if (!open) {
      return;
    }

    returnFocusRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cancelRef.current?.focus();

    /** Escape でキャンセル */
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onCancel();
      }
    }
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      const el = returnFocusRef.current;
      if (el instanceof HTMLElement && document.contains(el)) {
        el.focus();
      }
    };
  }, [open, onCancel]);

  if (!open) {
    return null;
  }

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4'
      role='presentation'
      onClick={onCancel}
    >
      <div
        role='dialog'
        aria-modal='true'
        aria-labelledby={`${inputId}-title`}
        className='w-full max-w-md rounded-lg bg-white p-6 shadow-lg'
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id={`${inputId}-title`} className='text-lg font-bold'>
          {title}
        </h2>
        <PromptDialogField
          inputId={inputId}
          label={label}
          value={value}
          placeholder={placeholder}
          onChange={setValue}
          onConfirm={onConfirm}
        />
        <PromptDialogActions
          cancelRef={cancelRef}
          cancelLabel={cancelLabel}
          confirmLabel={confirmLabel}
          onCancel={onCancel}
          onConfirm={() => onConfirm(value.trim())}
        />
      </div>
    </div>
  );
}
