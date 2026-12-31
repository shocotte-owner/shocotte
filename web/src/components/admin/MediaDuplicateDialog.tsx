import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { MediaDuplicateConflict } from '@/lib/adminMediaUpload';
import { useEffect, useRef, type RefObject } from 'react';

/** 重複 upload 時の上書き / 別名選択ダイアログ */
export function MediaDuplicateDialog({
  conflict,
  busy,
  onOverwrite,
  onSaveAsNew,
  onCancel,
}: {
  conflict: MediaDuplicateConflict | null;
  busy: boolean;
  onOverwrite: () => void;
  onSaveAsNew: () => void;
  onCancel: () => void;
}) {
  const { t } = useAdminI18n();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<Element | null>(null);

  useEffect(() => {
    if (!conflict) {
      return;
    }

    returnFocusRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cancelRef.current?.focus();

    /** Escape でダイアログを閉じる */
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
  }, [conflict, onCancel]);

  if (!conflict) {
    return null;
  }

  const fileName = conflict.duplicateOf.originalName;
  const matchLabel =
    conflict.matchType === 'name'
      ? t('ui.media.duplicateMatchName')
      : t('ui.media.duplicateMatchHash');

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4'
      role='presentation'
      onClick={onCancel}
      data-testid='media-duplicate-dialog'
    >
      <div
        role='alertdialog'
        aria-modal='true'
        aria-labelledby='media-duplicate-title'
        aria-describedby='media-duplicate-message'
        className='w-full max-w-md rounded-lg bg-white p-6 shadow-lg'
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id='media-duplicate-title' className='text-lg font-bold'>
          {t('ui.media.duplicateTitle')}
        </h2>
        <p id='media-duplicate-message' className='mt-2 text-sm text-slate-600'>
          {t('ui.media.duplicateMessage', { fileName, matchType: matchLabel })}
        </p>
        <MediaDuplicateDialogActions
          busy={busy}
          cancelRef={cancelRef}
          onCancel={onCancel}
          onOverwrite={onOverwrite}
          onSaveAsNew={onSaveAsNew}
        />
      </div>
    </div>
  );
}

/** 重複ダイアログのボタン行 */
function MediaDuplicateDialogActions({
  busy,
  cancelRef,
  onCancel,
  onOverwrite,
  onSaveAsNew,
}: {
  busy: boolean;
  cancelRef: RefObject<HTMLButtonElement | null>;
  onCancel: () => void;
  onOverwrite: () => void;
  onSaveAsNew: () => void;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end'>
      <button
        ref={cancelRef}
        type='button'
        onClick={onCancel}
        disabled={busy}
        className='rounded border border-slate-300 px-4 py-2 text-sm disabled:opacity-50'
      >
        {t('ui.media.duplicateCancel')}
      </button>
      <button
        type='button'
        onClick={onSaveAsNew}
        disabled={busy}
        data-testid='media-duplicate-save-as-new'
        className='rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50'
      >
        {t('ui.media.duplicateSaveAsNew')}
      </button>
      <button
        type='button'
        onClick={onOverwrite}
        disabled={busy}
        data-testid='media-duplicate-overwrite'
        className='rounded bg-red-600 px-4 py-2 text-sm text-white disabled:opacity-50'
      >
        {t('ui.media.duplicateOverwrite')}
      </button>
    </div>
  );
}
