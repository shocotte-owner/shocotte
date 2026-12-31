/**
 * fieldErrors から 1 キーを除いた新オブジェクトを返す。
 * キーが無ければ同一参照を返す（不要な再レンダー回避）。
 */
export function omitFieldError(
  fieldErrors: Record<string, string>,
  key: string,
): Record<string, string> {
  if (!(key in fieldErrors)) {
    return fieldErrors;
  }
  const next = { ...fieldErrors };
  delete next[key];
  return next;
}

/** Laravel 422 の errors オブジェクトをフィールド → 先頭メッセージに畳む */
export function fieldErrorsFromLaravel(
  errors: Record<string, string[]> | undefined,
): Record<string, string> {
  if (!errors) {
    return {};
  }

  const out: Record<string, string> = {};
  for (const [key, messages] of Object.entries(errors)) {
    const first = messages?.[0];
    if (typeof first === 'string' && first.length > 0) {
      out[key] = first;
    }
  }
  return out;
}

/**
 * 設定保存 422 の per-key エラーを解決する（settings.siteName）
 */
export function settingFieldError(
  fieldErrors: Record<string, string>,
  settingKey: string,
): string | undefined {
  return fieldErrors[`settings.${settingKey}`];
}

/**
 * 設定キーとその配下（settings.topSections.*）のエラー文言を返す
 */
export function settingFieldErrorsWithChildren(
  fieldErrors: Record<string, string>,
  settingKey: string,
): string[] {
  const prefix = `settings.${settingKey}`;
  const messages: string[] = [];
  for (const [key, message] of Object.entries(fieldErrors)) {
    if (key === prefix || key.startsWith(`${prefix}.`)) {
      messages.push(message);
    }
  }

  return messages;
}

/**
 * TOP セクション本文の CSS 検証エラー（settings.topSections.{id}.{locale}）
 */
export function topSectionBodyHtmlCssError(
  fieldErrors: Record<string, string>,
  sectionId: string,
  locale: string,
): string | undefined {
  return fieldErrors[`settings.topSections.${sectionId}.${locale}`];
}

/**
 * 固定ページ formParts のフィールドエラー（API は formParts.0.fieldKey 形式）
 */
export function formPartFieldError(
  fieldErrors: Record<string, string>,
  index: number,
  field: string,
): string | undefined {
  return fieldErrors[`formParts.${index}.${field}`];
}
