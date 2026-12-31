import {
  readAdminSidebarOpen,
  writeAdminSidebarOpen,
} from '@/lib/adminSidebarCookie';
import { useCallback, useEffect, useState } from 'react';

const DESKTOP_QUERY = '(min-width: 768px)';

/**
 * 管理サイドバーの開閉（デスクトップは cookie、モバイルはドロワー）
 */
export function useAdminSidebar(pathname: string) {
  const [isDesktop, setIsDesktop] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(DESKTOP_QUERY);
    /** メディアクエリの一致状態を isDesktop に反映する */
    const syncDesktop = () => setIsDesktop(media.matches);
    syncDesktop();
    media.addEventListener('change', syncDesktop);
    return () => media.removeEventListener('change', syncDesktop);
  }, []);

  const applyDesktopPreference = useCallback(() => {
    setSidebarOpen(readAdminSidebarOpen());
  }, []);

  useEffect(() => {
    if (isDesktop) {
      applyDesktopPreference();
    } else {
      setSidebarOpen(false);
    }
  }, [isDesktop, applyDesktopPreference]);

  useEffect(() => {
    if (!isDesktop) {
      setSidebarOpen(false);
    }
  }, [pathname, isDesktop]);

  useEffect(() => {
    if (!sidebarOpen || isDesktop) {
      return;
    }

    /** Escape キーでモバイルドロワーを閉じる */
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setSidebarOpen(false);
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen, isDesktop]);

  /** サイドバーの開閉状態を更新し、デスクトップでは cookie に保存する */
  function setSidebar(next: boolean) {
    setSidebarOpen(next);
    if (isDesktop) {
      writeAdminSidebarOpen(next);
    }
  }

  /** サイドバーの開閉を切り替える */
  function toggleSidebar() {
    setSidebar(!sidebarOpen);
  }

  /** サイドバーを閉じる */
  function closeSidebar() {
    setSidebarOpen(false);
  }

  return {
    isDesktop,
    sidebarOpen,
    toggleSidebar,
    closeSidebar,
  };
}
