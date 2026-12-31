'use client';

import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import {
  EMPTY_ADMIN_SECURITY_FORM,
  type AdminSecurityForm,
  type AdminSecurityIntent,
  type AdminSecurityState,
} from '@/lib/adminSecurity';
import {
  resendAdminSecurity,
  submitAdminSecurity,
} from '@/lib/adminSecurityFlow';
import { apiGet } from '@/lib/browserClient';
import { useEffect, useState } from 'react';

/** 本人用画面の入力と秘密情報をメモリー内だけに保持する */
export function useAdminSecurity() {
  const { t } = useAdminI18n();
  const [state, setState] = useState<AdminSecurityState | null>(null);
  const [form, setForm] = useState<AdminSecurityForm>(
    EMPTY_ADMIN_SECURITY_FORM,
  );
  /** 一部の入力だけを更新する */
  function patch(value: Partial<AdminSecurityForm>) {
    setForm((current) => ({ ...current, ...value }));
  }
  useEffect(() => {
    let active = true;
    apiGet<AdminSecurityState>('/admin/security')
      .then((value) => {
        if (active) setState(value);
      })
      .catch((err: unknown) => {
        if (active) patch({ error: getApiErrorState(err, t).banner });
      });
    return () => {
      active = false;
    };
  }, [t]);
  const context = {
    form,
    patch,
    t,
    /** 操作後の本人状態を読み直す */
    async refresh() {
      setState(await apiGet<AdminSecurityState>('/admin/security'));
    },
  };
  return {
    ...form,
    state,
    /** パスワードの入力 */
    setPassword(password: string) {
      patch({ password });
    },
    /** コードの入力 */
    setCode(code: string) {
      patch({ code });
    },
    /** 本人が選んだ操作を確認から始める */
    begin(intent: AdminSecurityIntent) {
      setForm({ ...EMPTY_ADMIN_SECURITY_FORM, intent, phase: 'password' });
    },
    /** 現在の段階の入力を送信する */
    submit() {
      return submitAdminSecurity(context);
    },
    /** 確認メールを再送する */
    resend() {
      return resendAdminSecurity(context);
    },
    /** 入力と一度だけ表示した材料を破棄する */
    cancel() {
      setForm(EMPTY_ADMIN_SECURITY_FORM);
    },
  };
}
