import { formControlBorderClass } from '@/lib/formControlClass';
import { multilineFieldClass } from '@/lib/multilineFieldClass';
import type { FormPartWire } from '@/lib/types';
import { match } from 'ts-pattern';

/** 公開フォームパーツフィールド共通 props */
export type PublicFormPartFieldProps = {
  part: FormPartWire;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  disabled: boolean;
  /** true のときテーマ側 form.part.label があるので見出しを出さない */
  hideLabel?: boolean;
  /** 1 行テンプレの入力枠 class（単行入力にだけ適用） */
  chromeClassName?: string;
};

/**
 * テーマの入力枠 class を単行入力にだけ使うか
 *
 * @param part フォームパーツ
 */
export function usesSingleLineFormPartChrome(part: FormPartWire): boolean {
  return match(part.partType)
    .with('textarea', 'checkbox', 'radio', () => false)
    .otherwise(() => true);
}

/** 複数選択チェックボックスの値を切替 */
export function toggleCheckboxMulti(current: string, option: string): string {
  const selected = current === '' ? [] : current.split('|');
  const next = selected.includes(option)
    ? selected.filter((v) => v !== option)
    : [...selected, option];

  return next.join('|');
}

/** パーツ種別に応じた input type を返す */
export function inputTypeForPart(part: FormPartWire): string {
  return match(part.partType)
    .with('input_email', () => 'email')
    .with('input_number', () => 'number')
    .otherwise(() => 'text');
}

/** 公開フォームの複数行入力クラス */
export function publicTextareaClass(hasError: boolean): string {
  return `${multilineFieldClass} rounded-md border bg-background p-2 text-foreground disabled:opacity-50 ${formControlBorderClass(hasError)}`;
}
