/**
 * バリデーションエラー時の入力枠クラス。
 * 既定の border-* と併用するときは後勝ちになるよう末尾に付ける。
 */
export function controlErrorClass(hasError: boolean): string {
  return hasError ? 'border-red-500' : '';
}
