import type { FormPartWire } from '@/lib/types';

/** 公開フォームへ入れる会員の氏名とメール */
export type MemberPublicFormIdentity = {
  name: string | null;
  email: string;
};

/**
 * 空欄なら会員の値を入れる
 *
 * @param current 今の入力
 * @param fieldKey 欄のキー
 * @param value 会員の値。空なら入れない
 */
function fillEmpty(
  current: Record<string, string>,
  fieldKey: string,
  value: string,
): void {
  const existing = current[fieldKey];
  if (existing !== undefined && existing !== '') {
    return;
  }
  if (value === '') {
    return;
  }
  current[fieldKey] = value;
}

/**
 * 空の氏名・メール欄へ会員情報を入れる
 *
 * すでに入力がある欄は変えない
 *
 * @param parts フォームの欄
 * @param member ログイン中の会員
 * @param current 今の入力
 */
export function memberPublicFormPrefill(
  parts: readonly FormPartWire[],
  member: MemberPublicFormIdentity,
  current: Record<string, string>,
): Record<string, string> {
  const emailParts = parts.filter((part) => part.partType === 'input_email');
  const next = { ...current };
  const name = member.name ?? '';

  for (const part of parts) {
    if (
      part.partType === 'input_email' &&
      (part.fieldKey === 'email' || emailParts.length === 1)
    ) {
      fillEmpty(next, part.fieldKey, member.email);
      continue;
    }

    if (part.fieldKey === 'name' && part.partType === 'input_text') {
      fillEmpty(next, part.fieldKey, name);
    }
  }

  return next;
}
