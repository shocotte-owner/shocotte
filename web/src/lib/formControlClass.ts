/**
 * 公開サイト・会員フォームの入力枠・送信ボタン class（テーマトークン）
 */

/**
 * 検証エラー時の入力枠
 *
 * @param hasError 検証エラー
 */
export function formControlBorderClass(hasError: boolean): string {
  return hasError ? 'border-red-500' : 'border-border';
}

/**
 * 認証・公開フォームの単行入力 class
 *
 * @param inputClassName テーマの単行枠。未指定は既定
 * @param hasError 検証エラー
 */
export function resolveAuthInputClassName(
  inputClassName: string | undefined,
  hasError: boolean,
): string {
  if (inputClassName) {
    return `w-full px-3 disabled:opacity-50 ${inputClassName}${hasError ? ' border-red-500' : ''}`;
  }

  return `w-full rounded border bg-background p-2 text-foreground disabled:opacity-50 ${formControlBorderClass(hasError)}`;
}

/** 公開・会員フォームの送信ボタン */
export const formAccentSubmitClass =
  'rounded bg-accent px-4 py-2 text-accent-foreground disabled:opacity-50';

/** 公開・会員フォームの補助文言 */
export const formMutedTextClass = 'text-muted';

/** 公開・会員フォームの枠線ボタン（再送など） */
export const formBorderButtonClass =
  'w-full rounded border border-border px-4 py-2 text-sm disabled:opacity-50';

/** 規約本文などの枠 */
export const formScrollPanelClass =
  'prose prose-sm max-h-40 max-w-none overflow-y-auto rounded border border-border p-3 text-sm';
