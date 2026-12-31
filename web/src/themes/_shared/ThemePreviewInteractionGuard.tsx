'use client';

import {
  blockPreviewInteraction,
  shouldBlockPreviewKeydown,
} from '@/lib/themePreview/blockPreviewInteraction';
import { ThemePreviewModeContext } from '@/lib/themePreview/themePreviewMode';
import { useEffect, type ReactNode } from 'react';

/**
 * テーマプレビュー内のクリック・送信・リンク起動を止める
 *
 * @param children プレビュー本文
 */
export function ThemePreviewInteractionGuard({
  children,
}: {
  children: ReactNode;
}) {
  useEffect(() => {
    /** クリック・補助クリック・送信を止める */
    function onActivate(event: Event) {
      blockPreviewInteraction(event);
    }

    /** Enter / Space によるリンク・ボタン起動を止める */
    function onKeyDown(event: KeyboardEvent) {
      if (shouldBlockPreviewKeydown(event)) {
        blockPreviewInteraction(event);
      }
    }

    document.addEventListener('click', onActivate, true);
    document.addEventListener('auxclick', onActivate, true);
    document.addEventListener('submit', onActivate, true);
    document.addEventListener('keydown', onKeyDown, true);

    return () => {
      document.removeEventListener('click', onActivate, true);
      document.removeEventListener('auxclick', onActivate, true);
      document.removeEventListener('submit', onActivate, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, []);

  return (
    <ThemePreviewModeContext.Provider value={true}>
      {children}
    </ThemePreviewModeContext.Provider>
  );
}
