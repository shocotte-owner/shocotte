import { useEffect, useRef } from 'react';

/** 会員詳細モーダルのEscape・スクロール・フォーカス制御 */
export function useMemberDetailDialogFrame(
  open: boolean,
  onClose: () => void,
  suspendClose: boolean,
) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<Element | null>(null);
  const suspendCloseRef = useRef(suspendClose);

  useEffect(() => {
    suspendCloseRef.current = suspendClose;
  }, [suspendClose]);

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
      if (e.key === 'Escape' && !suspendCloseRef.current) {
        onClose();
      }
    }
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      const returnFocus = returnFocusRef.current;
      if (
        returnFocus instanceof HTMLElement &&
        document.contains(returnFocus)
      ) {
        returnFocus.focus();
      }
    };
  }, [open, onClose]);

  return closeRef;
}
