'use client';

import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import type { AdminLoginConfirmRequest } from '@/hooks/useAdminLoginSettingsConfirm';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import {
  viewAfterConfirmResponse,
  type AdminLoginConfirmPhase,
  type AdminLoginConfirmResult,
  type AdminLoginConfirmView,
} from '@/lib/adminLoginSettingsChange';
import { apiMutate } from '@/lib/browserClient';
import { useState } from 'react';

/** 確認画面が持つ入力と表示 */
type ConfirmFields = {
  phase: AdminLoginConfirmPhase;
  password: string;
  code: string;
  setBusy: (busy: boolean) => void;
  setError: (error: string | null) => void;
  present: (view: AdminLoginConfirmView) => void;
};

/** 認証設定の保存前確認を API とつなぐ */
export function useAdminLoginSettingsConfirmFlow(
  request: AdminLoginConfirmRequest,
  onFinished: (ok: boolean) => void,
) {
  const { t } = useAdminI18n();
  const [phase, setPhase] = useState<AdminLoginConfirmPhase>('password');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualKey, setManualKey] = useState<string | null>(null);
  const [qrSvg, setQrSvg] = useState<string | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [maskedDestination, setMaskedDestination] = useState<string | null>(
    null,
  );
  const fields: ConfirmFields = {
    phase,
    password,
    code,
    setBusy,
    setError,
    /**
     * 応答を画面へ反映する
     */
    present(view) {
      presentView(view, {
        setPhase,
        setManualKey,
        setQrSvg,
        setRecoveryCodes,
        setMaskedDestination,
        setCode,
      });
    },
  };

  return {
    phase,
    password,
    setPassword,
    code,
    setCode,
    busy,
    error,
    manualKey,
    qrSvg,
    recoveryCodes,
    maskedDestination,
    /** 現在のパスワードを確認する */
    submitPassword() {
      return run(
        fields,
        t,
        () => postReauth(password, null),
        (result) => applyReauth(result, request, onFinished, fields, t),
      );
    },
    /** 確認コードを送る */
    submitCode() {
      return sendCode(fields, request, onFinished, t);
    },
    /** リカバリーコードを保管したことを記録する */
    acknowledge() {
      return run(
        fields,
        t,
        () =>
          apiMutate<AdminLoginConfirmResult>(
            'POST',
            '/admin/settings/two-factor/destination/acknowledge',
          ),
        (result) => applyDestination(result, onFinished, fields, t),
      );
    },
    /** 確認をやめて保存しない */
    cancel() {
      onFinished(false);
    },
  };
}

/**
 * 確認 API の材料を入力状態へ反映する
 *
 * @param view 次の画面
 * @param set 画面の更新
 */
function presentView(
  view: AdminLoginConfirmView,
  set: {
    setPhase: (phase: AdminLoginConfirmPhase) => void;
    setManualKey: (value: string | null) => void;
    setQrSvg: (value: string | null) => void;
    setRecoveryCodes: (value: string[]) => void;
    setMaskedDestination: (value: string | null) => void;
    setCode: (value: string) => void;
  },
) {
  set.setPhase(view.phase);
  set.setManualKey(view.manualKey);
  set.setQrSvg(view.qrSvg);
  set.setRecoveryCodes(view.recoveryCodes);
  set.setMaskedDestination(view.maskedDestination);
  set.setCode('');
}

/**
 * 再認証または変更先のコードを送る
 *
 * @param fields 入力
 * @param request 開いている確認
 * @param onFinished 保存へ進むか
 * @param t 文言
 */
async function sendCode(
  fields: ConfirmFields,
  request: AdminLoginConfirmRequest,
  onFinished: (ok: boolean) => void,
  t: AdminTranslateFn,
) {
  if (fields.phase === 'reauth-code') {
    await run(
      fields,
      t,
      () => postReauth(fields.password, fields.code),
      (result) => applyReauth(result, request, onFinished, fields, t),
    );
    return;
  }
  await run(
    fields,
    t,
    () =>
      apiMutate<AdminLoginConfirmResult>(
        'POST',
        '/admin/settings/two-factor/destination/confirm',
        { code: fields.code },
      ),
    (result) => applyDestination(result, onFinished, fields, t),
  );
}

/**
 * 確認 API を送り、失敗したら文言を出す
 *
 * @param fields 入力
 * @param t 文言
 * @param action 確認 API
 * @param apply 応答の反映
 */
async function run(
  fields: ConfirmFields,
  t: AdminTranslateFn,
  action: () => Promise<AdminLoginConfirmResult | null>,
  apply: (result: AdminLoginConfirmResult) => Promise<void>,
) {
  fields.setBusy(true);
  fields.setError(null);
  try {
    const result = await action();
    if (result) {
      await apply(result);
    }
  } catch (err) {
    fields.setError(getApiErrorState(err, t).banner);
  } finally {
    fields.setBusy(false);
  }
}

/**
 * 再認証のあと、必要なときだけ変更先確認を始める
 *
 * @param result 再認証 API
 * @param request 開いている確認
 * @param onFinished 保存へ進むか
 * @param fields 入力
 * @param t 文言
 */
async function applyReauth(
  result: AdminLoginConfirmResult,
  request: AdminLoginConfirmRequest,
  onFinished: (ok: boolean) => void,
  fields: ConfirmFields,
  t: AdminTranslateFn,
) {
  if (result.status !== 'reauthenticated') {
    presentOrFail(result, 'reauth', onFinished, fields, t);
    return;
  }
  if (request.kind === 'reauth') {
    onFinished(true);
    return;
  }
  const started = await apiMutate<AdminLoginConfirmResult>(
    'POST',
    '/admin/settings/two-factor/destination',
    { method: request.method },
  );
  if (started) {
    presentOrFail(started, 'destination', onFinished, fields, t);
  }
}

/**
 * 変更先の応答を画面か保存完了へ進める
 *
 * @param result 変更先 API
 * @param onFinished 保存へ進むか
 * @param fields 入力
 * @param t 文言
 */
async function applyDestination(
  result: AdminLoginConfirmResult,
  onFinished: (ok: boolean) => void,
  fields: ConfirmFields,
  t: AdminTranslateFn,
) {
  presentOrFail(result, 'destination', onFinished, fields, t);
}

/**
 * 既知の応答なら画面を進め、未知なら失敗にする
 *
 * @param result 確認 API
 * @param source パスワード再認証か変更先か
 * @param onFinished 保存へ進むか
 * @param fields 入力
 * @param t 文言
 */
function presentOrFail(
  result: AdminLoginConfirmResult,
  source: 'reauth' | 'destination',
  onFinished: (ok: boolean) => void,
  fields: ConfirmFields,
  t: AdminTranslateFn,
) {
  const view = viewAfterConfirmResponse(result, source);
  if (view === null || view.phase === 'password') {
    fields.setError(t('ui.settings.adminTwoFactorConfirmFailed'));
    return;
  }
  if (view.phase === 'done') {
    onFinished(true);
    return;
  }
  fields.present(view);
}

/**
 * 現在のパスワードと、あれば追加コードを送る
 *
 * @param password 現在のパスワード
 * @param code 現在の確認コード
 */
function postReauth(password: string, code: string | null) {
  return apiMutate<AdminLoginConfirmResult>(
    'POST',
    '/admin/settings/two-factor/reauthenticate',
    { password, code },
  );
}
