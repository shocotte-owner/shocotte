import { match } from 'ts-pattern';

/** 本人用セキュリティ状態。操作の可否は API が決定する */
export type AdminSecurityState = {
  status: 'state';
  enabled: boolean;
  method: 'totp' | 'email';
  enrolled: boolean;
  recoveryCodesRemaining: number;
  reauthenticated: boolean;
  canEnroll: boolean;
  canRegenerate: boolean;
  canConfirmEmail: boolean;
  environmentBypass: boolean;
};

/** 本人が開始する操作 */
export type AdminSecurityIntent = 'enrollment' | 'email' | 'regenerate';

/** 本人用の確認画面の段階 */
export type AdminSecurityPhase =
  'idle' | 'password' | 'reauthCode' | 'enrollment' | 'email' | 'recovery';

/** 本人用操作 API の応答 */
export type AdminSecurityResult = {
  status:
    | 'reauthenticated'
    | 'codeRequired'
    | 'enrollment'
    | 'recoveryCodes'
    | 'completed';
  method?: string;
  manualKey?: string;
  qrSvg?: string;
  recoveryCodes?: string[];
  maskedDestination?: string;
};

/** 再認証後に開始する操作の URL */
export function adminSecurityStartPath(intent: AdminSecurityIntent): string {
  return match(intent)
    .with('enrollment', () => '/admin/security/enrollment/start')
    .with('email', () => '/admin/security/email/send')
    .with('regenerate', () => '/admin/security/recovery-codes/regenerate')
    .exhaustive();
}

/** 既知の応答から表示段階を解決する。未知の応答では画面を進めない */
export function adminSecurityResultPhase(
  result: AdminSecurityResult,
  source: 'reauth' | 'operation',
): AdminSecurityPhase | null {
  return match(result.status)
    .with('reauthenticated', 'completed', () => null)
    .with('codeRequired', () =>
      source === 'reauth' ? ('reauthCode' as const) : ('email' as const),
    )
    .with('enrollment', () => 'enrollment' as const)
    .with('recoveryCodes', () => 'recovery' as const)
    .otherwise(() => null);
}

/** 本人用フォームが保持する入力と一度だけの表示 */
export type AdminSecurityForm = {
  phase: AdminSecurityPhase;
  intent: AdminSecurityIntent;
  password: string;
  code: string;
  material: AdminSecurityResult | null;
  busy: boolean;
  error: string | null;
  completed: boolean;
};

/** 操作を始める前のフォーム */
export const EMPTY_ADMIN_SECURITY_FORM: AdminSecurityForm = {
  phase: 'idle',
  intent: 'enrollment',
  password: '',
  code: '',
  material: null,
  busy: false,
  error: null,
  completed: false,
};
