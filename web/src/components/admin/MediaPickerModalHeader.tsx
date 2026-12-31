import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { RefObject } from 'react';

/** メディアピッカーのヘッダー（タイトル・検索・件数・閉じる） */
export function MediaPickerModalHeader({
  closeRef,
  searchInput,
  total,
  onSearchChange,
  onClose,
}: {
  closeRef: RefObject<HTMLButtonElement | null>;
  searchInput: string;
  total: number;
  onSearchChange: (value: string) => void;
  onClose: () => void;
}) {
  const { t } = useAdminI18n();

  return (
    <header className='flex shrink-0 flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3'>
      <h2 id='media-picker-title' className='text-lg font-bold text-slate-900'>
        {t('ui.mediaPicker.title')}
      </h2>
      <div className='min-w-[12rem] flex-1'>
        <label htmlFor='media-picker-q' className='sr-only'>
          {t('ui.mediaPicker.search')}
        </label>
        <input
          id='media-picker-q'
          type='search'
          value={searchInput}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t('ui.mediaPicker.search')}
          className='w-full max-w-md rounded border border-slate-300 px-3 py-2 text-sm'
          data-testid='media-picker-search'
        />
      </div>
      <p className='text-sm text-slate-500'>
        {t('ui.lists.totalCount', { total })}
      </p>
      <button
        ref={closeRef}
        type='button'
        onClick={onClose}
        className='rounded border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50'
        data-testid='media-picker-close'
      >
        {t('ui.mediaPicker.close')}
      </button>
    </header>
  );
}
