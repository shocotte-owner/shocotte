import { useEffect, useRef, type RefObject } from 'react';

/** モーダルのフォーカス・スクロールロック */
export function useModalA11y(
  open: boolean,
  onClose: () => void,
  busy = false,
  initialFocusRef?: RefObject<HTMLElement | null>,
) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<Element | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) {
      return;
    }

    returnFocusRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
      const el = returnFocusRef.current;
      if (el instanceof HTMLElement && document.contains(el)) {
        el.focus();
      }
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const target = initialFocusRef?.current ?? cancelRef.current;
    target?.focus();
  }, [open, initialFocusRef]);

  useEffect(() => {
    if (!open) {
      return;
    }

    /** Escape で閉じる */
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !busy) {
        onCloseRef.current();
      }
    }
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
    };
  }, [open, busy]);

  return cancelRef;
}
