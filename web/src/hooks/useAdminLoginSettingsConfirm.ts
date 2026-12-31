'use client';

import type { SettingRow } from '@/components/admin/SettingFieldControl';
import {
  adminLoginConfirmKind,
  adminLoginDraft,
  type AdminLoginConfirmKind,
} from '@/lib/adminLoginSettingsChange';
import { useRef, useState } from 'react';

/** 保存を止めて出している確認 */
export type AdminLoginConfirmRequest = {
  kind: Exclude<AdminLoginConfirmKind, 'none'>;
  method: 'totp' | 'email';
};

/**
 * 認証設定の変更があるとき、保存の前に確認画面を開く
 */
export function useAdminLoginSettingsConfirm() {
  const [request, setRequest] = useState<AdminLoginConfirmRequest | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);

  /** 変更がなければそのまま保存し、あれば確認が終わるまで待つ */
  function ensure(saved: SettingRow[], draft: SettingRow[]): Promise<boolean> {
    const savedDraft = adminLoginDraft(saved);
    const next = adminLoginDraft(draft);
    const kind = adminLoginConfirmKind(savedDraft, next);
    if (kind === 'none') {
      return Promise.resolve(true);
    }

    resolver.current?.(false);
    return new Promise((resolve) => {
      resolver.current = resolve;
      setRequest({ kind, method: next.method });
    });
  }

  /** 確認を終える。成功したときだけ保存へ進む */
  function finish(ok: boolean) {
    resolver.current?.(ok);
    resolver.current = null;
    setRequest(null);
  }

  return { request, ensure, finish };
}
