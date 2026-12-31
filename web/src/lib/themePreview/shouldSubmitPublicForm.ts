/**
 * 公開フォームを実送信してよいか
 *
 * @param isThemePreview テーマプレビュー内か
 */
export function shouldSubmitPublicForm(isThemePreview: boolean): boolean {
  return !isThemePreview;
}
