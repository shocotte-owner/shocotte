import { AdminLocaleSwitcher } from '@/components/admin/AdminLocaleSwitcher';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { AdminButton } from './ui';

/** 管理画面ヘッダー右アクション（言語切替・公開サイト） */
export function AdminHeaderActions() {
  const { t } = useAdminI18n();

  return (
    <div className='flex shrink-0 items-center gap-2 sm:gap-3'>
      <AdminLocaleSwitcher compact />
      <AdminButton
        variant='secondary'
        className='inline-flex items-center gap-1.5 px-2.5 py-2 text-xs sm:px-4 sm:text-sm'
        aria-label={t('ui.shell.viewPublicSite')}
        onClick={() => window.open('/', '_blank')}
      >
        <svg
          width='16'
          height='16'
          viewBox='0 0 24 24'
          fill='none'
          stroke='currentColor'
          strokeWidth='2'
          strokeLinecap='round'
          strokeLinejoin='round'
          aria-hidden
        >
          <path d='M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6' />
          <path d='M15 3h6v6' />
          <path d='M10 14 21 3' />
        </svg>
        <span className='hidden sm:inline'>{t('ui.shell.viewPublicSite')}</span>
      </AdminButton>
    </div>
  );
}
