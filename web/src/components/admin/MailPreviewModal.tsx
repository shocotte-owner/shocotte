import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useEffect, useRef } from 'react';

/** Escape / body scroll / フォーカス復帰 */
function useMailPreviewDialogFrame(open: boolean, onClose: () => void) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    returnFocusRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    /** Escape で閉じる */
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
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
  }, [open, onClose]);

  return closeRef;
}

/** トランザクションメール HTML プレビューモーダル */
export function MailPreviewModal({
  open,
  title,
  html,
  onClose,
}: {
  open: boolean;
  title: string;
  html: string | null;
  onClose: () => void;
}) {
  const { t } = useAdminI18n();
  const closeRef = useMailPreviewDialogFrame(open, onClose);

  if (!open || html === null) {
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
        aria-labelledby='mail-preview-title'
        className='flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg bg-white shadow-lg'
        onClick={(e) => e.stopPropagation()}
      >
        <div className='flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-6 py-4'>
          <h2
            id='mail-preview-title'
            className='text-lg font-bold text-slate-900'
          >
            {title}
          </h2>
          <button
            ref={closeRef}
            type='button'
            onClick={onClose}
            className='rounded border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50'
          >
            {t('ui.common.close')}
          </button>
        </div>
        <div className='min-h-0 flex-1 bg-slate-100 p-3'>
          <iframe
            title={title}
            srcDoc={html}
            sandbox=''
            className='h-[min(70vh,640px)] w-full rounded border border-slate-200 bg-white'
          />
        </div>
      </div>
    </div>
  );
}
