import { ApiClientError } from '@/lib/apiClientError';
import { updateBrowserEcMemberShippingProfile } from '@/lib/browserClient/ecShippingProfile';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import type { PublicEcMemberShippingProfile } from '@/lib/ecMemberShippingProfile';
import { useState, type FormEvent } from 'react';

/**
 * 会員送付先プロフィールの編集・保存
 *
 * @param initialProfile SSR 時点のプロフィール
 * @param t              翻訳
 */
export function useEcShippingProfilePage(
  initialProfile: PublicEcMemberShippingProfile,
  t: (key: string) => string,
) {
  const [profile, setProfile] = useState(initialProfile);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  /**
   * 入力変更時に該当フィールドのエラーを消す
   *
   * @param key フィールドキー
   */
  function clearFieldError(key: string): void {
    clearFormFieldError(setFieldErrors, setError, key);
  }

  /**
   * 保存する
   *
   * @param e フォームイベント
   */
  async function handleSave(e: FormEvent): Promise<void> {
    e.preventDefault();
    if (pending) {
      return;
    }
    setPending(true);
    setError(null);
    setFieldErrors({});
    setSaved(false);
    try {
      const next = await updateBrowserEcMemberShippingProfile(profile);
      setProfile(next);
      setSaved(true);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setFieldErrors(err.fieldErrors);
        setError(
          Object.keys(err.fieldErrors).length > 0
            ? t('ui.ec.checkoutValidationSummary')
            : err.message,
        );
      } else {
        setError(t('ui.ec.shippingProfileSaveFailed'));
      }
    } finally {
      setPending(false);
    }
  }

  return {
    profile,
    setProfile,
    pending,
    error,
    fieldErrors,
    clearFieldError,
    saved,
    handleSave,
  };
}
