'use client';

import { SiteNavDropdownPanel } from './SiteNavDropdownPanel';
import { resolveNavLinkClass } from './siteNavActive';
import { useSiteNavDropdown } from './useSiteNavDropdown';

/** プルダウン子リンク */
export type SiteNavDropdownItem = {
  label: string;
  href: string;
};

/** portal パネル描画用 props */
type SiteNavDropdownPanelProps = {
  open: boolean;
  panelPosition: ReturnType<typeof useSiteNavDropdown>['panelPosition'];
  pathname: string;
  items: SiteNavDropdownItem[];
  activeLinkClassName?: string;
  hoverCapable: boolean;
  openMenu: () => void;
  scheduleClose: () => void;
  close: () => void;
};

/** 開いているときだけ portal パネルを描画する */
function SiteNavDropdownOpenPanel({
  open,
  panelPosition,
  pathname,
  items,
  activeLinkClassName,
  hoverCapable,
  openMenu,
  scheduleClose,
  close,
}: SiteNavDropdownPanelProps) {
  if (!open || !panelPosition) {
    return null;
  }

  return (
    <SiteNavDropdownPanel
      position={panelPosition}
      pathname={pathname}
      items={items}
      activeLinkClassName={activeLinkClassName}
      onOpen={hoverCapable ? openMenu : undefined}
      onClose={hoverCapable ? scheduleClose : undefined}
      onSelect={close}
    />
  );
}

/** 公開ナビのホバー／クリックで開くプルダウン */
export function SiteNavDropdown({
  label,
  items,
  pathname,
  linkClassName,
  activeLinkClassName,
  isTriggerActive = false,
  opensUpward = false,
}: {
  label: string;
  items: SiteNavDropdownItem[];
  pathname: string;
  linkClassName?: string;
  activeLinkClassName?: string;
  isTriggerActive?: boolean;
  opensUpward?: boolean;
}) {
  const {
    open,
    panelPosition,
    rootRef,
    buttonRef,
    hoverCapable,
    openMenu,
    toggleMenu,
    scheduleClose,
    close,
  } = useSiteNavDropdown(opensUpward);

  const triggerClassName = resolveNavLinkClass(
    ['cursor-pointer', linkClassName].filter(Boolean).join(' '),
    activeLinkClassName,
    isTriggerActive,
  );

  return (
    <div
      ref={rootRef}
      className={opensUpward ? 'relative min-w-0' : 'relative shrink-0'}
      onMouseEnter={hoverCapable ? openMenu : undefined}
      onMouseLeave={hoverCapable ? scheduleClose : undefined}
    >
      <button
        ref={buttonRef}
        type='button'
        className={triggerClassName}
        aria-expanded={open}
        aria-haspopup='true'
        aria-current={isTriggerActive ? 'true' : undefined}
        onClick={(event) => {
          event.stopPropagation();
          toggleMenu();
        }}
      >
        {label}
      </button>
      <SiteNavDropdownOpenPanel
        open={open}
        panelPosition={panelPosition}
        pathname={pathname}
        items={items}
        activeLinkClassName={activeLinkClassName}
        hoverCapable={hoverCapable}
        openMenu={openMenu}
        scheduleClose={scheduleClose}
        close={close}
      />
    </div>
  );
}
