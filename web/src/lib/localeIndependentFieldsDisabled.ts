/**
 * 編集言語が主言語以外のとき、locale 非依存フィールドを disabled にするか
 *
 * 公開多言語 ON かつ編集言語スイッチャー表示中にだけ効く
 *
 * @param options 保存中フラグと編集言語コンテキスト
 */
export function localeIndependentFieldsDisabled(options: {
  busy?: boolean;
  showSwitcher: boolean;
  editLocale: string;
  primaryLocale: string;
}): boolean {
  return (
    Boolean(options.busy) ||
    (options.showSwitcher && options.editLocale !== options.primaryLocale)
  );
}
