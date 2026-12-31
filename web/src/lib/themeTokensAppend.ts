/** 取込パッケージ直下の追加 CSS（任意）。tokens.css の末尾へ足す */
export const THEME_TOKENS_APPEND_FILE_NAME = 'tokens.append.css';

/**
 * 取込入力の追加 CSS ファイル名か
 *
 * @param fileName ベース名
 */
export function isThemeTokensAppendFileName(fileName: string): boolean {
  return fileName === THEME_TOKENS_APPEND_FILE_NAME;
}
