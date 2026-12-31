import type { AdminFormPartWire, FormPartType } from '@/lib/types';
import { match } from 'ts-pattern';

/** パーツ行の React key（fieldKey と独立。入力中の再マウント防止） */
export function createFormPartRowKey(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `fp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** 管理 UI で選択可能なパーツ種別 */
export const PART_TYPE_VALUES: FormPartType[] = [
  'input_text',
  'input_email',
  'input_number',
  'input_regex',
  'datepicker',
  'textarea',
  'radio',
  'checkbox',
];

/** ラジオ・チェックボックスで選択肢が必要か判定 */
export function partTypeNeedsOptions(partType: FormPartType): boolean {
  return match(partType)
    .with('radio', () => true)
    .with('checkbox', () => true)
    .otherwise(() => false);
}

/** 正規表現フィールドでバリデーション用正規表現が必要か判定 */
export function partTypeNeedsValidationRegex(partType: FormPartType): boolean {
  return match(partType)
    .with('input_regex', () => true)
    .otherwise(() => false);
}

/** 日付ピッカー種別か判定 */
export function partTypeIsDatepicker(partType: FormPartType): boolean {
  return match(partType)
    .with('datepicker', () => true)
    .otherwise(() => false);
}

/** パーツ削除後に新規追加インデックスを繰り下げ */
export function shiftAddedIndicesAfterRemove(
  indices: Set<number>,
  removed: number,
): Set<number> {
  const next = new Set<number>();
  for (const i of indices) {
    match({ before: i < removed, after: i > removed })
      .with({ before: true }, () => {
        next.add(i);
      })
      .with({ after: true }, () => {
        next.add(i - 1);
      })
      .otherwise(() => undefined);
  }
  return next;
}

/** パーツ並び替え時に新規追加インデックスを入れ替え */
export function swapAddedIndices(
  indices: Set<number>,
  a: number,
  b: number,
): Set<number> {
  const next = new Set(indices);
  const hasA = next.has(a);
  const hasB = next.has(b);
  if (hasA) {
    next.delete(a);
    next.add(b);
  }
  if (hasB) {
    next.delete(b);
    next.add(a);
  }
  return next;
}

/** パーツ種別変更時の派生フィールドを整える */
export function partWithType(
  part: AdminFormPartWire,
  nextType: FormPartType,
): AdminFormPartWire {
  return {
    ...part,
    partType: nextType,
    options: partTypeNeedsOptions(nextType)
      ? Array.isArray(part.options)
        ? part.options
        : []
      : null,
    validationRegex: partTypeNeedsValidationRegex(nextType)
      ? (part.validationRegex ?? '')
      : null,
    birthdate: partTypeIsDatepicker(nextType)
      ? (part.birthdate ?? false)
      : false,
  };
}
