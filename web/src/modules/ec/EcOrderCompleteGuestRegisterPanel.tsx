'use client';

import {
  isMemberRegistrationAvailable,
  MemberAuthSettingsMessage,
} from '@/components/site/MemberAuthSettingsMessage';
import { MemberPublicSettingsLoadError } from '@/components/site/MemberPublicSettingsLoadError';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { usePublicSettingsLoad } from '@/hooks/usePublicSettingsLoad';
import { attachBrowserEcGuestOrder } from '@/lib/browserClient/ecOrder';
import { formMutedTextClass } from '@/lib/formControlClass';
import type { SiteSettings } from '@/lib/siteSettingsShared';
import { EcOrderCompleteGuestRegisterChoice } from '@/modules/ec/EcOrderCompleteGuestRegisterChoice';
import { EcOrderCompleteGuestRegisterForm } from '@/modules/ec/EcOrderCompleteGuestRegisterForm';
import { EcOrderCompleteGuestRegisterPending } from '@/modules/ec/EcOrderCompleteGuestRegisterPending';
import { useEffect, useState } from 'react';
import { match } from 'ts-pattern';

/** スキップ状態の sessionStorage キー */
function skipStorageKey(orderNumber: string): string {
  return `ec.orderComplete.registerSkipped:${orderNumber}`;
}

/** ゲスト登録パネルの表示フェーズ */
type GuestRegisterPhase =
  'boot' | 'choice' | 'form' | 'skipped' | 'pending' | 'attached' | 'idle';

/**
 * 注文完了のゲスト任意登録・紐付けパネル
 *
 * @param contactEmail     注文の連絡先メール（初期値）
 * @param contactName      注文の連絡先氏名（初期値）
 * @param orderNumber      注文番号（スキップ隔離）
 * @param initialLoggedIn  SSR 時点で会員ログイン済みか
 */
export function EcOrderCompleteGuestRegisterPanel({
  contactEmail,
  contactName,
  orderNumber,
  initialLoggedIn,
}: {
  contactEmail: string;
  contactName: string;
  orderNumber: string;
  initialLoggedIn: boolean;
}) {
  const { status, retry } = usePublicSettingsLoad();
  const { t } = usePublicI18n();

  return match(status)
    .with({ kind: 'loading' }, () => (
      <p className={`text-sm ${formMutedTextClass}`}>
        {t('ui.common.loading')}
      </p>
    ))
    .with({ kind: 'error' }, () => (
      <MemberPublicSettingsLoadError onRetry={retry} />
    ))
    .with({ kind: 'ready' }, ({ settings }) => (
      <GuestRegisterPanelReady
        settings={settings}
        contactEmail={contactEmail}
        contactName={contactName}
        orderNumber={orderNumber}
        initialLoggedIn={initialLoggedIn}
      />
    ))
    .exhaustive();
}

/**
 * 設定読込後のパネル
 */
function GuestRegisterPanelReady({
  settings,
  contactEmail,
  contactName,
  orderNumber,
  initialLoggedIn,
}: {
  settings: SiteSettings;
  contactEmail: string;
  contactName: string;
  orderNumber: string;
  initialLoggedIn: boolean;
}) {
  const { t } = usePublicI18n();
  const registrationAvailable = isMemberRegistrationAvailable(settings);
  const [phase, setPhase] = useState<GuestRegisterPhase>(
    initialLoggedIn ? 'idle' : 'boot',
  );
  const [pendingEmail, setPendingEmail] = useState(contactEmail);
  const [attachMessage, setAttachMessage] = useState<string | null>(null);

  useGuestRegisterBootPhase({
    initialLoggedIn,
    orderNumber,
    phase,
    registrationAvailable,
    setPhase,
  });
  useAttachWhenLoggedIn({
    initialLoggedIn,
    t,
    setPhase,
    setAttachMessage,
  });

  return (
    <GuestRegisterPhaseView
      phase={phase}
      settings={settings}
      registrationAvailable={registrationAvailable}
      contactEmail={contactEmail}
      contactName={contactName}
      orderNumber={orderNumber}
      pendingEmail={pendingEmail}
      attachMessage={attachMessage}
      setPhase={setPhase}
      setPendingEmail={setPendingEmail}
      setAttachMessage={setAttachMessage}
      t={t}
    />
  );
}

/**
 * スキップ／登録可否の初期フェーズ
 */
function useGuestRegisterBootPhase({
  initialLoggedIn,
  orderNumber,
  phase,
  registrationAvailable,
  setPhase,
}: {
  initialLoggedIn: boolean;
  orderNumber: string;
  phase: GuestRegisterPhase;
  registrationAvailable: boolean;
  setPhase: (p: GuestRegisterPhase) => void;
}): void {
  useEffect(() => {
    if (initialLoggedIn || phase !== 'boot') {
      return;
    }
    if (window.sessionStorage.getItem(skipStorageKey(orderNumber)) === '1') {
      setPhase('skipped');
      return;
    }
    setPhase(registrationAvailable ? 'choice' : 'idle');
  }, [initialLoggedIn, orderNumber, phase, registrationAvailable, setPhase]);
}

/**
 * ログイン済みなら完了セッション注文を紐付ける
 */
function useAttachWhenLoggedIn({
  initialLoggedIn,
  t,
  setPhase,
  setAttachMessage,
}: {
  initialLoggedIn: boolean;
  t: (key: string) => string;
  setPhase: (p: GuestRegisterPhase) => void;
  setAttachMessage: (m: string | null) => void;
}): void {
  useEffect(() => {
    if (!initialLoggedIn) {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const result = await attachBrowserEcGuestOrder();
        if (cancelled) {
          return;
        }
        if (result.attached) {
          setPhase('attached');
          setAttachMessage(t('ui.ec.guestRegisterAttached'));
          return;
        }
        setPhase('idle');
      } catch {
        if (!cancelled) {
          setPhase('idle');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [initialLoggedIn, setAttachMessage, setPhase, t]);
}

/**
 * フェーズごとの表示
 */
function GuestRegisterPhaseView({
  phase,
  settings,
  registrationAvailable,
  contactEmail,
  contactName,
  orderNumber,
  pendingEmail,
  attachMessage,
  setPhase,
  setPendingEmail,
  setAttachMessage,
  t,
}: {
  phase: GuestRegisterPhase;
  settings: SiteSettings;
  registrationAvailable: boolean;
  contactEmail: string;
  contactName: string;
  orderNumber: string;
  pendingEmail: string;
  attachMessage: string | null;
  setPhase: (p: GuestRegisterPhase) => void;
  setPendingEmail: (email: string) => void;
  setAttachMessage: (m: string | null) => void;
  t: (key: string) => string;
}) {
  if (phase === 'boot' || phase === 'skipped' || phase === 'idle') {
    return null;
  }

  if (phase === 'attached') {
    return (
      <section className='space-y-2 rounded border border-border px-4 py-4'>
        <p className='text-sm font-medium'>{attachMessage}</p>
      </section>
    );
  }

  if (phase === 'pending') {
    return (
      <EcOrderCompleteGuestRegisterPending
        email={pendingEmail}
        onAttached={() => {
          setAttachMessage(t('ui.ec.guestRegisterAttached'));
          setPhase('attached');
        }}
      />
    );
  }

  if (!registrationAvailable) {
    return <MemberAuthSettingsMessage settings={settings} />;
  }

  /** 登録せずに注文完了としてパネルを閉じる */
  const skipRegister = (): void => {
    window.sessionStorage.setItem(skipStorageKey(orderNumber), '1');
    setPhase('skipped');
  };

  if (phase === 'choice') {
    return (
      <EcOrderCompleteGuestRegisterChoice
        t={t}
        onRegister={() => {
          setPhase('form');
        }}
        onSkip={skipRegister}
      />
    );
  }

  return (
    <EcOrderCompleteGuestRegisterForm
      settings={settings}
      contactEmail={contactEmail}
      contactName={contactName}
      onPending={(email) => {
        setPendingEmail(email);
        setPhase('pending');
      }}
      onAttached={() => {
        setAttachMessage(t('ui.ec.guestRegisterAttached'));
        setPhase('attached');
      }}
    />
  );
}
