/**
 * 部品 HTML の公開日サンプルから表示パターンを読む
 */

/**
 * bind 要素内のサンプル文字列から表示パターンを返す
 *
 * 日付に見えなければ null（同梱の公開翻訳に任せる）。
 *
 * @param sample 要素内テキスト
 */
export function publishedDatePatternFromSample(sample: string): string | null {
  const text = sample.trim();
  const japanese = /(\d{4})年(\d{1,2})月(\d{1,2})日/.exec(text);
  if (japanese) {
    const monthToken = japanese[2].length === 2 ? 'MM' : 'M';
    const dayToken = japanese[3].length === 2 ? 'DD' : 'D';

    return `YYYY年${monthToken}月${dayToken}日`;
  }

  const numeric = /(\d{4})([./-])(\d{1,2})\2(\d{1,2})/.exec(text);
  if (numeric) {
    const separator = numeric[2];
    const monthToken = numeric[3].length === 2 ? 'MM' : 'M';
    const dayToken = numeric[4].length === 2 ? 'DD' : 'D';

    return `YYYY${separator}${monthToken}${separator}${dayToken}`;
  }

  return null;
}
