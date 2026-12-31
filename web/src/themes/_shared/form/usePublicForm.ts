'use client';

import { getApiErrorState } from '@/hooks/useAdminList';
import { apiMutate, getMemberProfile } from '@/lib/browserClient';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import { memberPublicFormPrefill } from '@/lib/memberPublicFormPrefill';
import { shouldSubmitPublicForm } from '@/lib/themePreview/shouldSubmitPublicForm';
import { useThemePreviewMode } from '@/lib/themePreview/themePreviewMode';
import type { PublicFormData } from '@/lib/types';
import { useCallback, useEffect, useState } from 'react';

/** usePublicForm の返却型 */
export interface UsePublicFormResult {
  form: PublicFormData;
  values: Record<string, string>;
  banner: string | null;
  fieldErrors: Record<string, string>;
  busy: boolean;
  sentMessage: string | null;
  isEmpty: boolean;
  isSubmitted: boolean;
  submit: (e: React.SubmitEvent) => Promise<void>;
  setValue: (fieldKey: string, value: string) => void;
}

/** 公開フォームの送信状態・POST ロジック（UI なし） */
export function usePublicForm(form: PublicFormData): UsePublicFormResult {
  const isThemePreview = useThemePreviewMode();
  const [values, setValues] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const setValue = useCallback((fieldKey: string, value: string) => {
    setValues((prev) => ({ ...prev, [fieldKey]: value }));
    clearFormFieldError(setFieldErrors, setBanner, fieldKey);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void getMemberProfile()
      .then((member) => {
        if (cancelled) {
          return;
        }
        setValues((prev) => memberPublicFormPrefill(form.parts, member, prev));
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [form.parts]);

  /** フォーム送信処理 */
  const submit = useCallback(
    async (e: React.SubmitEvent) => {
      e.preventDefault();
      if (!shouldSubmitPublicForm(isThemePreview)) {
        return;
      }

      setBanner(null);
      setFieldErrors({});
      setBusy(true);
      try {
        const res = await apiMutate<{ message: string }>(
          'POST',
          `/forms/${form.slug}`,
          values,
        );
        setSentMessage(res?.message ?? form.successMessage);
      } catch (err) {
        const parsed = getApiErrorState(err);
        setBanner(parsed.banner);
        setFieldErrors(parsed.fieldErrors);
      } finally {
        setBusy(false);
      }
    },
    [form.slug, form.successMessage, isThemePreview, values],
  );

  return {
    form,
    values,
    banner,
    fieldErrors,
    busy,
    sentMessage,
    isEmpty: form.parts.length === 0,
    isSubmitted: sentMessage !== null,
    submit,
    setValue,
  };
}
