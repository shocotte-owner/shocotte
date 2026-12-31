import { createContext, useContext } from 'react';

/** テーマプレビュー文書かどうか（公開面は false） */
export const ThemePreviewModeContext = createContext(false);

/**
 * テーマプレビュー内か
 */
export function useThemePreviewMode(): boolean {
  return useContext(ThemePreviewModeContext);
}
