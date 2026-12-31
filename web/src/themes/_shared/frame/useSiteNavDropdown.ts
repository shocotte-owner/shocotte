'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  measureSiteNavPanelPosition,
  type SiteNavPanelPosition,
} from './siteNavDropdownPosition';
import { useFinePointerHover } from './useFinePointerHover';

const NAV_ROW_ANCHOR = '[data-nav-dropdown-anchor]';

/** 公開ナビプルダウンの開閉・座標・外側クリック処理 */
export function useSiteNavDropdown(opensUpward: boolean) {
  const [open, setOpen] = useState(false);
  const [panelPosition, setPanelPosition] =
    useState<SiteNavPanelPosition | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverCapable = useFinePointerHover();

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useLayoutEffect(() => {
    if (!open || !buttonRef.current) {
      setPanelPosition(null);
      return;
    }

    /** overflow 祖先を抜けて viewport 基準で配置する */
    function updatePosition() {
      const trigger = buttonRef.current;
      if (!trigger) {
        return;
      }

      const rowAnchor = rootRef.current?.closest(NAV_ROW_ANCHOR);
      const panelTop = opensUpward
        ? undefined
        : rowAnchor?.getBoundingClientRect().bottom;

      setPanelPosition(
        measureSiteNavPanelPosition(trigger, {
          preferUpward: opensUpward,
          panelTop,
        }),
      );
    }

    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [open, opensUpward]);

  useEffect(() => {
    if (!open) {
      return;
    }

    /** メニュー外クリックで閉じる */
    function onDocPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        const target = event.target as HTMLElement;
        if (!target.closest('[data-site-nav-dropdown-panel]')) {
          setOpen(false);
        }
      }
    }

    document.addEventListener('pointerdown', onDocPointerDown);
    return () => document.removeEventListener('pointerdown', onDocPointerDown);
  }, [open]);

  /** ドロップダウンを開く */
  function openMenu() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpen(true);
  }

  /** タップで開閉（モバイル向け） */
  function toggleMenu() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpen((current) => !current);
  }

  /** 少し遅らせて閉じる（ボタン→パネル移動の切れ目対策） */
  function scheduleClose() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = setTimeout(() => {
      setOpen(false);
      closeTimerRef.current = null;
    }, 120);
  }

  /** 選択後に即閉じる */
  function close() {
    setOpen(false);
  }

  return {
    open,
    panelPosition,
    rootRef,
    buttonRef,
    hoverCapable,
    openMenu,
    toggleMenu,
    scheduleClose,
    close,
  };
}
