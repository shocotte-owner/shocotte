/**
 * フィールド下に詳細エラーを出す画面向けのバナー文言。
 * parseApiError は先頭フィールドを banner に載せるため、表示側で要約に差し替える。
 * （文言は当面固定。管理 i18n キー化は別途）
 */
export const FORM_VALIDATION_SUMMARY = '入力内容を確認してください。';

/**
 * fieldErrors があるときは要約バナー、なければ元の banner を返す
 */
export function formAlertBanner(
  banner: string | null,
  fieldErrors: Record<string, string>,
): string | null {
  if (Object.keys(fieldErrors).length > 0) {
    return FORM_VALIDATION_SUMMARY;
  }
  return banner;
}
