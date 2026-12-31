/**
 * EC view の外枠 class（製品既定ページ vs テーマ差し込み）
 *
 * @param hideChrome テーマ部品内なら true
 * @param fullChromeClass 製品既定のページ枠 class
 */
export function ecViewShellClass(
  hideChrome: boolean | undefined,
  fullChromeClass: string,
): string {
  return hideChrome === true ? 'space-y-6' : fullChromeClass;
}
