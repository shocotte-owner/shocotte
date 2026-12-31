import { useEffect, type RefObject } from 'react';

/** 外側クリック・Escape で閉じるポップオーバー制御 */
export function useDismissibleOverlay(
  open: boolean,
  onClose: () => void,
  rootRef: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (!open) {
      return;
    }
    /** ルート要素外のクリックでオーバーレイを閉じる */
    const onDoc = (e: MouseEvent) => {
      const el = rootRef.current;
      if (el && !el.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open, onClose, rootRef]);

  useEffect(() => {
    if (!open) {
      return;
    }
    /** Escape キーでオーバーレイを閉じる */
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
}
