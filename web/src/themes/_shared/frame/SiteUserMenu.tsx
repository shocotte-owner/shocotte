'use client';

import { LocalizedPublicLink } from '@/components/site/LocalizedPublicLink';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { logout } from '@/lib/browserClient';
import { storePublicAuthFlashMessage } from '@/lib/publicAuthFlash';
import { publicHref } from '@/lib/publicHref';
import {
  isMemberLoginAvailable,
  isMemberRegistrationAvailable,
} from '@/lib/siteSettingsShared';
import type { AuthUser } from '@/lib/types';
import { userDisplayName } from '@/lib/userDisplayName';
import type { SiteUserMenuProps } from '@/themes/_shared/contracts';
import {
  MemberMenuLogoutIcon,
  MemberMenuMyPageIcon,
  MemberMenuPersonIcon,
} from '@/themes/_shared/frame/SiteUserMenuIcons';
import { useFinePointerHover } from '@/themes/_shared/frame/useFinePointerHover';
import { useEffect, useRef, useState } from 'react';

/** ナビ同余白（D）＋行左アイコン（A）。テーマ token のみ */
const memberMenuNavItemClassName =
  'flex w-full items-center gap-2 truncate px-4 py-2 text-left text-sm text-foreground transition-colors hover:bg-foreground/5';

/** ログアウト行（A: 破壊的操作として区別） */
const memberMenuLogoutClassName =
  'flex w-full items-center gap-2 truncate px-4 py-2 text-left text-sm text-red-600 transition-colors hover:bg-red-600/10 hover:text-red-700 disabled:opacity-50';

/**
 * 会員メニューの開閉（ホバー／クリック・外側クリック）
 *
 * @param hoverCapable 細ポインタホバーが使えるか
 */
function useMemberMenuOpen(hoverCapable: boolean) {
  const rootRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    /** メニュー外クリックで閉じる */
    function onDocPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener('pointerdown', onDocPointerDown);
    return () => document.removeEventListener('pointerdown', onDocPointerDown);
  }, [open]);

  /** ホバー開始で開く */
  function openMenu() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpen(true);
  }

  /** ホバー終了を少し遅らせて閉じる */
  function scheduleClose() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = setTimeout(() => {
      setOpen(false);
      closeTimerRef.current = null;
    }, 150);
  }

  /** クリックで開閉する */
  function toggleMenu() {
    setOpen((prev) => !prev);
  }

  return {
    rootRef,
    open,
    setOpen,
    openMenu,
    scheduleClose,
    toggleMenu,
    rootProps: {
      onMouseEnter: hoverCapable ? openMenu : undefined,
      onMouseLeave: hoverCapable ? scheduleClose : undefined,
    },
  };
}

/** 開いている会員メニューパネル（A の構成 × D のナビ同型シェル） */
function SiteUserMenuSignedInPanel({
  displayName,
  email,
  canAccessBackend,
  busy,
  error,
  onClose,
  onLogout,
  myPageLabel,
  logoutLabel,
}: {
  displayName: string;
  email: string;
  canAccessBackend: boolean;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onLogout: () => void;
  myPageLabel: string;
  logoutLabel: string;
}) {
  return (
    <div
      role='menu'
      data-testid='public-member-menu'
      className='absolute right-0 z-40 pt-1'
    >
      <div className='min-w-40 max-w-[min(100vw-2rem,16rem)] overflow-hidden rounded-md border border-border bg-background py-1 shadow-md'>
        <div className='px-4 py-2'>
          <p className='truncate text-sm font-medium text-foreground'>
            {displayName}
          </p>
          <p className='truncate text-xs text-muted'>{email}</p>
        </div>
        <div className='my-1 border-t border-border' aria-hidden='true' />
        {!canAccessBackend ? (
          <LocalizedPublicLink
            role='menuitem'
            href='/member/account'
            className={memberMenuNavItemClassName}
            onClick={onClose}
          >
            <MemberMenuMyPageIcon />
            <span className='min-w-0 truncate'>{myPageLabel}</span>
          </LocalizedPublicLink>
        ) : null}
        <button
          type='button'
          role='menuitem'
          disabled={busy}
          onClick={onLogout}
          className={memberMenuLogoutClassName}
        >
          <MemberMenuLogoutIcon />
          <span className='min-w-0 truncate'>{logoutLabel}</span>
        </button>
        {error ? (
          <p className='px-4 py-2 text-xs text-red-600'>{error}</p>
        ) : null}
      </div>
    </div>
  );
}

/** ログイン済みユーザーのメニュー（アイコン＋ホバー／クリック） */
function SiteUserMenuSignedIn({
  user,
  canAccessBackend,
}: {
  user: AuthUser;
  canAccessBackend: boolean;
}) {
  const i18n = usePublicI18n();
  const { t } = i18n;
  const hoverCapable = useFinePointerHover();
  const { rootRef, open, setOpen, toggleMenu, rootProps } =
    useMemberMenuOpen(hoverCapable);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const displayName = userDisplayName(user.name, user.email);

  /** ログアウトしてトップへ遷移する */
  async function handleLogout() {
    setBusy(true);
    setError(null);
    try {
      await logout();
      storePublicAuthFlashMessage(t('ui.member.flash.logoutSuccess'));
      window.location.assign(publicHref('/', i18n));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t('ui.member.flash.logoutFailed'),
      );
      setBusy(false);
    }
  }

  return (
    <div ref={rootRef} className='relative shrink-0' {...rootProps}>
      <button
        type='button'
        data-testid='public-member-menu-trigger'
        aria-haspopup='menu'
        aria-expanded={open}
        aria-label={displayName}
        onClick={toggleMenu}
        className='flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:text-accent aria-expanded:text-accent'
      >
        <MemberMenuPersonIcon className='h-[1.125rem] w-[1.125rem]' />
      </button>
      {open ? (
        <SiteUserMenuSignedInPanel
          displayName={displayName}
          email={user.email}
          canAccessBackend={canAccessBackend}
          busy={busy}
          error={error}
          onClose={() => setOpen(false)}
          onLogout={() => void handleLogout()}
          myPageLabel={t('ui.member.nav.myPage')}
          logoutLabel={
            busy ? t('ui.member.nav.logoutBusy') : t('ui.member.nav.logout')
          }
        />
      ) : null}
    </div>
  );
}

/**
 * ゲスト向け会員認証リンク
 *
 * PC（md+）: テーマプレースホルダに会員登録があれば出す（設定 OFF なら出さない）。
 * SP: ログインのみ（ヘッダ崩れ防止。製品側で強制）。
 */
function SiteUserMenuGuest({
  settings,
  guestShowRegister = true,
}: Pick<SiteUserMenuProps, 'settings' | 'guestShowRegister'>) {
  const { t } = usePublicI18n();
  const showLogin = isMemberLoginAvailable(settings);
  const showRegisterOnPc =
    guestShowRegister && isMemberRegistrationAvailable(settings);

  if (!showLogin && !showRegisterOnPc) {
    return null;
  }

  return (
    <span className='flex shrink-0 items-center gap-3 whitespace-nowrap text-sm'>
      {showLogin ? (
        <LocalizedPublicLink
          href='/member/login'
          className='text-accent hover:underline'
        >
          {t('ui.member.nav.login')}
        </LocalizedPublicLink>
      ) : null}
      {showRegisterOnPc ? (
        <LocalizedPublicLink
          href='/member/register'
          className='hidden text-muted hover:underline md:inline'
        >
          {t('ui.member.nav.register')}
        </LocalizedPublicLink>
      ) : null}
    </span>
  );
}

/** 公開サイトの認証メニュー */
export function SiteUserMenu({
  user,
  canAccessBackend,
  settings,
  guestShowRegister,
}: SiteUserMenuProps) {
  if (user) {
    return (
      <SiteUserMenuSignedIn user={user} canAccessBackend={canAccessBackend} />
    );
  }

  return (
    <SiteUserMenuGuest
      settings={settings}
      guestShowRegister={guestShowRegister}
    />
  );
}
