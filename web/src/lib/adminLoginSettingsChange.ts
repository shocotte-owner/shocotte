import {
  ADMIN_TWO_FACTOR_ENABLED_KEY,
  ADMIN_TWO_FACTOR_METHOD_KEY,
} from '@/components/admin/AdminLoginSettingsSection';
import type { SettingRow } from '@/components/admin/SettingFieldControl';
import { settingRowValue } from '@/lib/adminSettingsKeys';
import { match } from 'ts-pattern';

/** 保存前の確認が要る変更 */
export type AdminLoginConfirmKind = 'none' | 'reauth' | 'destination';

/** 画面上の二段階認証の値 */
export type AdminLoginDraft = {
  enabled: '0' | '1';
  method: 'totp' | 'email';
};

/** 確認 API の応答から次の画面を決める */
export type AdminLoginConfirmPhase =
  | 'password'
  | 'reauth-code'
  | 'destination-code'
  | 'enrollment'
  | 'recovery'
  | 'done';

/** 確認画面に出す材料 */
export type AdminLoginConfirmView = {
  phase: AdminLoginConfirmPhase;
  manualKey: string | null;
  qrSvg: string | null;
  recoveryCodes: string[];
  maskedDestination: string | null;
};

/** 確認 API が返す JSON */
export type AdminLoginConfirmResult = {
  status?: string;
  method?: string;
  maskedDestination?: string;
  manualKey?: string;
  qrSvg?: string;
  recoveryCodes?: string[];
};

/** 設定行から二段階認証の草案を読む */
export function adminLoginDraft(rows: SettingRow[]): AdminLoginDraft {
  const enabled = settingRowValue(rows, ADMIN_TWO_FACTOR_ENABLED_KEY, '0');
  const method = settingRowValue(rows, ADMIN_TWO_FACTOR_METHOD_KEY, 'totp');

  return {
    enabled: enabled === '1' ? '1' : '0',
    method: method === 'email' ? 'email' : 'totp',
  };
}

/**
 * ON と方式変更は変更先確認、OFF は再認証だけ
 *
 * @param saved 読み込んだ値
 * @param draft 編集中の値
 */
export function adminLoginConfirmKind(
  saved: AdminLoginDraft,
  draft: AdminLoginDraft,
): AdminLoginConfirmKind {
  if (saved.enabled === draft.enabled && saved.method === draft.method) {
    return 'none';
  }
  if (
    draft.enabled === '1' &&
    (saved.enabled !== '1' || saved.method !== draft.method)
  ) {
    return 'destination';
  }

  return 'reauth';
}

/**
 * 確認 API の応答を画面状態にする
 *
 * 再認証の完了は null。呼び出し側が保存か変更先の開始へ進む。
 *
 * @param result 確認 API
 * @param source パスワード再認証か変更先か
 */
export function viewAfterConfirmResponse(
  result: AdminLoginConfirmResult,
  source: 'reauth' | 'destination',
): AdminLoginConfirmView | null {
  return match(result.status)
    .with('reauthenticated', () => null)
    .with('destinationConfirmed', () => emptyView('done'))
    .with('codeRequired', () => ({
      ...emptyView(source === 'reauth' ? 'reauth-code' : 'destination-code'),
      maskedDestination: result.maskedDestination ?? null,
    }))
    .with('enrollment', () => ({
      ...emptyView('enrollment'),
      manualKey: result.manualKey ?? null,
      qrSvg: result.qrSvg ?? null,
    }))
    .with('recoveryCodes', 'acknowledgeRequired', () => ({
      ...emptyView('recovery'),
      recoveryCodes: result.recoveryCodes ?? [],
    }))
    .otherwise(() => null);
}

/**
 * 空の確認画面
 *
 * @param phase 次の画面
 */
function emptyView(phase: AdminLoginConfirmPhase): AdminLoginConfirmView {
  return {
    phase,
    manualKey: null,
    qrSvg: null,
    recoveryCodes: [],
    maskedDestination: null,
  };
}
