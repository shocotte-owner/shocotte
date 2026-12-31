import { useAdminI18n } from '@/hooks/useAdminI18n';

/** サイドバー開閉トグル（アイコンのみ） */
export function AdminSidebarToggle({
  open,
  isDesktop,
  onClick,
}: {
  open: boolean;
  isDesktop: boolean;
  onClick: () => void;
}) {
  const { t } = useAdminI18n();
  const controlsId = isDesktop ? 'admin-sidebar' : 'admin-mobile-nav';
  const ariaLabel = open
    ? isDesktop
      ? t('ui.shell.closeSidebar')
      : t('ui.shell.closeMenu')
    : t('ui.shell.openSidebar');

  return (
    <button
      type='button'
      onClick={onClick}
      aria-expanded={open}
      aria-controls={controlsId}
      aria-label={ariaLabel}
      className='inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 md:rounded md:border md:border-slate-300 md:bg-white md:hover:bg-slate-50'
    >
      {open && isDesktop ? (
        <svg
          width='18'
          height='18'
          viewBox='0 0 24 24'
          fill='none'
          stroke='currentColor'
          strokeWidth='2'
          strokeLinecap='round'
          aria-hidden
        >
          <path d='M15 6l-6 6 6 6' />
        </svg>
      ) : open ? (
        <svg
          width='18'
          height='18'
          viewBox='0 0 24 24'
          fill='none'
          stroke='currentColor'
          strokeWidth='2'
          aria-hidden
        >
          <path d='M6 6l12 12M18 6L6 18' />
        </svg>
      ) : (
        <svg
          width='18'
          height='18'
          viewBox='0 0 24 24'
          fill='none'
          stroke='currentColor'
          strokeWidth='2'
          strokeLinecap='round'
          aria-hidden
        >
          <path d='M4 6h16M4 12h16M4 18h16' />
        </svg>
      )}
    </button>
  );
}
