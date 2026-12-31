/**
 * 管理プレビューで編集中ドラフトを staticPage として出すか。
 * 未登録でも title / body に入力があれば保存前プレビューできる
 *
 * @param registered 専用ページが保存済みか
 * @param title      編集中 locale の見出し
 * @param body       編集中 locale の本文 HTML
 */
export function shouldPreviewNotFoundDraftAsPage(
  registered: boolean,
  title: string,
  body: string,
): boolean {
  if (registered) {
    return true;
  }

  if (title.trim() !== '') {
    return true;
  }

  const trimmedBody = body.trim();
  return !(trimmedBody === '' || trimmedBody === '<p></p>');
}
