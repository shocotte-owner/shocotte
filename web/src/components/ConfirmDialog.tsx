import { useEffect, useRef } from 'react';
import { match } from 'ts-pattern';

/** 確認ボタンの用途 */
type ConfirmDialogTone = 'danger' | 'primary';

/** 確認ボタンの色を解決する */
function confirmButtonClass(tone: ConfirmDialogTone): string {
  return match(tone)
    .with(
      'danger',
      () =>
        'rounded bg-red-600 px-4 py-2 text-sm text-white disabled:opacity-50',
    )
    .with(
      'primary',
      () =>
        'rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50',
    )
    .exhaustive();
}

/** 削除等の破壊的操作確認ダイアログ */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = '実行',
  cancelLabel = 'キャンセル',
  busyLabel = '処理中…',
  tone = 'danger',
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  busyLabel?: string;
  tone?: ConfirmDialogTone;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    returnFocusRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    cancelRef.current?.focus();

    /** Escapeキーでダイアログを閉じる */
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
        role='alertdialog'
        aria-modal='true'
        aria-labelledby='confirm-title'
        aria-describedby='confirm-message'
        className='w-full max-w-md rounded-lg bg-white p-6 shadow-lg'
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id='confirm-title' className='text-lg font-bold'>
          {title}
        </h2>
        <p id='confirm-message' className='mt-2 text-sm text-gray-600'>
          {message}
        </p>
        <div className='mt-6 flex justify-end gap-2'>
          <button
            ref={cancelRef}
            type='button'
            onClick={onCancel}
            disabled={busy}
            className='rounded border px-4 py-2 text-sm disabled:opacity-50'
          >
            {cancelLabel}
          </button>
          <button
            type='button'
            onClick={onConfirm}
            disabled={busy}
            className={confirmButtonClass(tone)}
          >
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
