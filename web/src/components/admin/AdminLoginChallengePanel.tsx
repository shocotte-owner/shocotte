import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import {
  acknowledgeAdminLoginEnrollment,
  cancelAdminLoginChallenge,
  confirmAdminTotpEnrollment,
  isAdminLoginChallenge,
  recoverAdminLogin,
  resendAdminLoginChallenge,
  startAdminTotpEnrollment,
  verifyAdminLoginChallenge,
  type AdminLoginChallenge,
  type AdminLoginResponse,
} from '@/lib/browserClient';
import { formAlertBanner } from '@/lib/formAlertBanner';
import { useEffect, useState, type SubmitEvent } from 'react';
import { match } from 'ts-pattern';
import { AdminLoginChallengeForm } from './AdminLoginChallengeViews';

/**
 * 再送まで待つ秒数
 *
 * @param challenge 未完了要求
 * @param now 現在時刻
 */
function resendWaitSeconds(
  challenge: AdminLoginChallenge,
  now: number,
): number {
  if (challenge.resendAvailableAt === null) {
    return 0;
  }
  const at = Date.parse(challenge.resendAvailableAt);

  return Number.isNaN(at) ? 0 : Math.max(0, Math.ceil((at - now) / 1000));
}

/**
 * 次操作に合わせて確認 API を呼ぶ
 *
 * @param challenge 未完了要求
 * @param code 入力コード
 */
function submitChallenge(
  challenge: AdminLoginChallenge,
  code: string,
): Promise<AdminLoginResponse> {
  return match(challenge.next)
    .with('startEnrollment', () => startAdminTotpEnrollment())
    .with('acknowledgeEnrollment', () => acknowledgeAdminLoginEnrollment())
    .with('confirmEnrollment', () => confirmAdminTotpEnrollment(code))
    .otherwise(() => verifyAdminLoginChallenge(code));
}

/** 追加認証フォームのエラー表示 */
function useChallengeErrors() {
  const { t } = useAdminI18n();
  const [banner, setBanner] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  return {
    banner,
    fieldErrors,
    /** API エラーを表示する */
    fail(err: unknown) {
      const parsed = getApiErrorState(err, t);
      setBanner(parsed.banner);
      setFieldErrors(parsed.fieldErrors);
    },
    /** 前のエラーを取り消す */
    clear() {
      setBanner(null);
      setFieldErrors({});
    },
  };
}

/** 認証要求の期限と再送間隔を表示するための現在時刻 */
function useChallengeClock() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

/** 管理ログインの追加認証と初回登録 */
export function AdminLoginChallengePanel({
  challenge,
  onChallenge,
  onAuthenticated,
  onCancel,
}: {
  challenge: AdminLoginChallenge;
  onChallenge: (next: AdminLoginChallenge) => void;
  onAuthenticated: () => Promise<void>;
  onCancel: () => void;
}) {
  const { banner, fieldErrors, fail, clear } = useChallengeErrors();
  const [code, setCode] = useState('');
  const [codeMode, setCodeMode] = useState<'normal' | 'personal' | 'reset'>(
    'normal',
  );
  const [busy, setBusy] = useState(false);
  const now = useChallengeClock();

  const expired = Date.parse(challenge.expiresAt) <= now;
  const wait = resendWaitSeconds(challenge, now);
  const showResend = match(challenge.next)
    .with('verifyEmail', 'verifyCode', () => true)
    .otherwise(() => false);
  const destination = challenge.maskedDestination ?? '';

  /** 次操作を送る */
  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (expired || busy) {
      return;
    }
    clear();
    setBusy(true);
    try {
      const result = await (codeMode === 'reset'
        ? recoverAdminLogin(code)
        : submitChallenge(challenge, code));
      if (isAdminLoginChallenge(result)) {
        setCode('');
        setCodeMode('normal');
        onChallenge(result);
        return;
      }
      await onAuthenticated();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  /** メールコードを再送する */
  async function resend() {
    setBusy(true);
    clear();
    try {
      onChallenge(await resendAdminLoginChallenge());
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  /** 未完了の要求を破棄してパスワード入力へ戻す */
  async function cancel() {
    setBusy(true);
    try {
      await cancelAdminLoginChallenge();
      onCancel();
    } catch (err) {
      fail(err);
      setBusy(false);
    }
  }

  return (
    <AdminLoginChallengeForm
      challenge={challenge}
      code={code}
      useRecovery={codeMode === 'personal'}
      useResetRecovery={codeMode === 'reset'}
      banner={formAlertBanner(banner, fieldErrors)}
      codeError={fieldErrors.code}
      busy={busy}
      expired={expired}
      wait={wait}
      showResend={showResend}
      destination={destination}
      onCode={setCode}
      onToggleRecovery={() => {
        setCode('');
        setCodeMode(codeMode === 'personal' ? 'normal' : 'personal');
      }}
      onToggleResetRecovery={() => {
        setCode('');
        setCodeMode(codeMode === 'reset' ? 'normal' : 'reset');
      }}
      onSubmit={(event) => void submit(event)}
      onResend={() => void resend()}
      onCancel={() => void cancel()}
    />
  );
}
