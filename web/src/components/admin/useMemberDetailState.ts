import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import type { UserRow } from '@/hooks/useUsersPageState';
import { storeAdminFlash } from '@/lib/adminFlash';
import type { AdminUserPayload } from '@/lib/browserClient';
import { fetchAdminUser, manuallyVerifyMemberEmail } from '@/lib/browserClient';
import type { RoleSlug } from '@/lib/types';
import { useEffect, useState } from 'react';

/** 任意コールバック未指定時の処理 */
function noop(): void {}

/** API 応答を一覧と共通のユーザー型に写す */
function toUserRow(fresh: AdminUserPayload): UserRow {
  return {
    id: fresh.id,
    name: fresh.name,
    email: fresh.email,
    role: fresh.role as RoleSlug,
    emailVerifiedAt: fresh.emailVerifiedAt,
    deletedAt: fresh.deletedAt,
  };
}

/** 退会済み会員か */
function isWithdrawn(user: UserRow): boolean {
  return user.deletedAt != null && user.deletedAt !== '';
}

/** 会員詳細の取得状態 */
function useMemberDetailProfile(open: boolean, user: UserRow | null) {
  const [detail, setDetail] = useState<UserRow | null>(null);

  useEffect(() => {
    if (!open || user === null) {
      setDetail(null);
      return;
    }

    setDetail(user);
    let cancelled = false;

    void fetchAdminUser(user.id)
      .then((fresh) => {
        if (!cancelled) {
          setDetail(toUserRow(fresh));
        }
      })
      .catch(() => {
        /* 退会済み等で show が失敗しても一覧行を使う */
      });

    return () => {
      cancelled = true;
    };
  }, [open, user]);

  return { detail, setDetail };
}

/** 会員メール手動認証の確認・実行状態 */
function useManualMemberEmailVerification({
  detail,
  setDetail,
  onVerified,
}: {
  detail: UserRow | null;
  setDetail: (user: UserRow) => void;
  onVerified: () => void;
}) {
  const { t } = useAdminI18n();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** 確認ダイアログを閉じる */
  function cancel(): void {
    if (!busy) {
      setConfirmOpen(false);
    }
  }

  /** API で認証済みにする */
  async function confirm(): Promise<void> {
    if (detail === null) {
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const fresh = await manuallyVerifyMemberEmail(detail.id);
      setDetail(toUserRow(fresh));
      setConfirmOpen(false);
      storeAdminFlash(t('ui.users.verifyEmailSuccess'));
      onVerified();
    } catch (err) {
      const parsed = getApiErrorState(err);
      setConfirmOpen(false);
      setError(parsed.banner || t('ui.users.verifyEmailFailed'));
    } finally {
      setBusy(false);
    }
  }

  /** 確認ダイアログを開く */
  function open(): void {
    setError(null);
    setConfirmOpen(true);
  }

  return { confirmOpen, busy, error, open, cancel, confirm };
}

/** 会員詳細モーダルの取得・手動認証状態 */
export function useMemberDetailState({
  open,
  user,
  onVerified,
}: {
  open: boolean;
  user: UserRow | null;
  onVerified?: () => void;
}) {
  const { detail, setDetail } = useMemberDetailProfile(open, user);
  const verification = useManualMemberEmailVerification({
    detail,
    setDetail,
    onVerified: onVerified ?? noop,
  });
  const withdrawn = detail !== null && isWithdrawn(detail);

  return {
    detail,
    withdrawn,
    canVerify: detail !== null && !withdrawn && !detail.emailVerifiedAt,
    verification,
  };
}
