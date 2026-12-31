import { omitFieldError } from '@/lib/validationErrors';
import type { Dispatch, SetStateAction } from 'react';

/**
 * 入力変更時に該当キーのフィールドエラーを消す。
 * 残りが空ならバナーも消す。
 */
export function clearFormFieldError(
  setFieldErrors: Dispatch<SetStateAction<Record<string, string>>>,
  setBanner: (banner: string | null) => void,
  key: string,
): void {
  setFieldErrors((prev) => {
    const next = omitFieldError(prev, key);
    if (next !== prev && Object.keys(next).length === 0) {
      setBanner(null);
    }
    return next;
  });
}
