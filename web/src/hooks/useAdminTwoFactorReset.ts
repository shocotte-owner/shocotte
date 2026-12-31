'use client';

import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import type { AdminSecurityResult } from '@/lib/adminSecurity';
import { apiGet, apiMutate } from '@/lib/browserClient';
import { useEffect, useState } from 'react';

/** 対象の認証状態と一度だけ返される復旧コード */
type ResetResult = {
  canReset?: boolean;
  canNotify?: boolean;
  recoveryCode?: string;
  recoveryExpiresAt?: string | null;
};

/** リセット操作の入力と確認段階 */
type ResetForm = {
  phase: 'idle' | 'password' | 'code' | 'result';
  reason: string;
  password: string;
  code: string;
  busy: boolean;
  error: string | null;
  notified: boolean;
  confirmation: boolean;
  method?: string;
};

/** 復旧コードと認証入力はメモリー内だけで保持する */
export function useAdminTwoFactorReset(userId: number) {
  const { t } = useAdminI18n();
  const path = `/admin/users/${userId}/two-factor`;
  const [result, setResult] = useState<ResetResult | null>(null);
  const [form, setForm] = useState<ResetForm>({
    phase: 'idle',
    reason: '',
    password: '',
    code: '',
    busy: false,
    error: null,
    notified: false,
    confirmation: false,
  });
  /** 入力状態を更新する */
  function patch(value: Partial<ResetForm>) {
    setForm((current) => ({ ...current, ...value }));
  }
  useEffect(() => {
    let active = true;
    apiGet<ResetResult>(path)
      .then((value) => {
        if (active) setResult((current) => ({ ...current, ...value }));
      })
      .catch((err: unknown) => {
        if (active) patch({ error: getApiErrorState(err, t).banner });
      });
    return () => {
      active = false;
    };
  }, [path, t]);
  /** 再認証が完了した場合だけリセットを実行する */
  async function submit(resend = false) {
    if (form.busy) return;
    patch({ busy: true, error: null });
    try {
      const auth = await apiMutate<AdminSecurityResult>(
        'POST',
        '/admin/security/reauthenticate',
        { password: form.password, code: resend ? null : form.code || null },
      );
      if (auth?.status === 'codeRequired') {
        patch({ phase: 'code', code: '', method: auth.method });
        return;
      }
      if (auth?.status !== 'reauthenticated')
        throw new Error(t('ui.security.unexpectedResponse'));
      patch({ password: '', code: '' });
      const reset = await apiMutate<ResetResult>('POST', `${path}/reset`, {
        reason: form.reason,
      });
      setResult(reset);
      patch({ phase: 'result' });
    } catch (err) {
      patch({ error: getApiErrorState(err, t).banner });
    } finally {
      patch({ busy: false });
    }
  }
  /** コードを含まない通知だけを再試行する */
  async function notify() {
    if (form.busy) return;
    patch({ busy: true, error: null, notified: false });
    try {
      await apiMutate('POST', `${path}/reset/notify`);
      patch({ notified: true });
    } catch (err) {
      patch({ error: getApiErrorState(err, t).banner });
    } finally {
      patch({ busy: false });
    }
  }
  return {
    form,
    result,
    patch,
    submit,
    notify,
    /** 確認と秘密情報を破棄する */
    close() {
      setResult((current) =>
        current ? { ...current, recoveryCode: undefined } : null,
      );
      patch({ phase: 'idle', reason: '', password: '', code: '', error: null });
    },
  };
}
