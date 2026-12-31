import { LocalizedPublicLink } from '@/components/site/LocalizedPublicLink';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { createPortal } from 'react-dom';
import { isNavHrefActive, resolveNavLinkClass } from './siteNavActive';
import type { SiteNavPanelPosition } from './siteNavDropdownPosition';

/** portal 経由で描画するプルダウンパネル */
export function SiteNavDropdownPanel({
  position,
  pathname,
  items,
  activeLinkClassName,
  onOpen,
  onClose,
  onSelect,
}: {
  position: SiteNavPanelPosition;
  pathname: string;
  items: { label: string; href: string }[];
  activeLinkClassName?: string;
  onOpen?: () => void;
  onClose?: () => void;
  onSelect: () => void;
}) {
  const { availableLocales } = usePublicI18n();
  const localeCodes = availableLocales.map((item) => item.code);
  const panelStyle =
    position.top !== undefined
      ? {
          top: position.top,
          left: position.left,
          maxHeight: position.maxHeight,
        }
      : {
          bottom: position.bottom,
          left: position.left,
          maxHeight: position.maxHeight,
        };

  return createPortal(
    <div
      data-site-nav-dropdown-panel
      className='fixed z-[60]'
      style={panelStyle}
      onMouseEnter={onOpen}
      onMouseLeave={onClose}
    >
      <div className='min-w-40 max-w-[min(100vw-2rem,16rem)] overflow-y-auto rounded-md border border-border bg-background py-1 shadow-md'>
        {items.map((child, childIndex) => {
          const isActive = isNavHrefActive(pathname, child.href, localeCodes);

          return (
            <LocalizedPublicLink
              key={`nav-child-${childIndex}-${child.href}`}
              href={child.href}
              className={resolveNavLinkClass(
                'block truncate px-4 py-2 text-sm text-foreground transition-colors hover:bg-foreground/5',
                activeLinkClassName,
                isActive,
              )}
              aria-current={isActive ? 'page' : undefined}
              onClick={onSelect}
            >
              {child.label}
            </LocalizedPublicLink>
          );
        })}
      </div>
    </div>,
    document.body,
  );
}
