'use client';

import { useAdminI18n } from '@/hooks/useAdminI18n';
import { storeAdminFlash } from '@/lib/adminFlash';
import { apiMutate } from '@/lib/browserClient';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import { useState } from 'react';
import { getApiErrorState } from './useAdminList';

/** useAdminForm のオプション */
interface UseAdminFormOptions {
  createPath: string;
  updatePath?: (id: number) => string;
  successMessage?: string;
  onSuccess?: () => void;
}

/** 管理フォーム共通: 保存・422 フィールドエラー・busy */
export function useAdminForm<T extends { id?: number }>({
  createPath,
  updatePath,
  successMessage,
  onSuccess,
}: UseAdminFormOptions) {
  const { t } = useAdminI18n();
  const resolvedSuccess = successMessage ?? t('ui.flash.saved');
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  /** 入力変更時に該当キーのフィールドエラーを消す（空ならバナーも消す） */
  function clearFieldError(key: string) {
    clearFormFieldError(setFieldErrors, setBanner, key);
  }

  /** 新規作成または更新を API に送信する */
  async function submit(values: T) {
    setSaving(true);
    setBanner(null);
    setFieldErrors({});
    try {
      if (values.id) {
        const path = updatePath
          ? updatePath(values.id)
          : `${createPath}/${values.id}`;
        await apiMutate('PUT', path, values);
      } else {
        await apiMutate('POST', createPath, values);
      }
      storeAdminFlash(resolvedSuccess);
      onSuccess?.();
    } catch (err) {
      const parsed = getApiErrorState(err, t);
      setBanner(parsed.banner);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSaving(false);
    }
  }

  return {
    saving,
    banner,
    fieldErrors,
    submit,
    setBanner,
    setFieldErrors,
    clearFieldError,
  };
}
