import { useEffect, useRef } from 'react';

/** モーダル表示時の focus / scroll lock */
export function useMediaPickerDialogFrame(
  open: boolean,
  onClose: () => void,
): React.RefObject<HTMLButtonElement | null> {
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

  return cancelRef;
}
