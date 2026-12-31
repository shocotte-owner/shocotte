import type { MediaItemRow } from '@/components/admin/AdminMediaGrid';
import { MediaPickerGrid } from '@/components/admin/MediaPickerGrid';
import { MediaPickerModalHeader } from '@/components/admin/MediaPickerModalHeader';
import { AdminEmpty, AdminPagination } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useMediaPickerDialogFrame } from '@/hooks/useMediaPickerDialogFrame';
import { usePaginatedList } from '@/hooks/usePaginatedList';
import { useEffect, useMemo, useState } from 'react';

const SEARCH_DEBOUNCE_MS = 300;

/** 許可されている最大 perPage（ピッカーは常にこれで取得） */
function resolveMediaPickerPerPage(allowed: number[]): number {
  if (allowed.length === 0) {
    return 50;
  }

  return Math.max(...allowed);
}

/** フルページメディアピッカー（検索・ページング・サムネグリッド） */
export function MediaPickerModal({
  open,
  onSelect,
  onClose,
  mimePrefix,
}: {
  open: boolean;
  onSelect: (item: MediaItemRow) => void;
  onClose: () => void;
  /** MIME プレフィックス絞込（例: image/） */
  mimePrefix?: string;
}) {
  const { t, listPerPageAllowed } = useAdminI18n();
  const closeRef = useMediaPickerDialogFrame(open, onClose);
  const [searchInput, setSearchInput] = useState('');
  const debouncedQ = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS);
  const pickerPerPage = useMemo(
    () => resolveMediaPickerPerPage(listPerPageAllowed),
    [listPerPageAllowed],
  );

  useEffect(() => {
    if (!open) {
      setSearchInput('');
    }
  }, [open]);

  const listQuery = useMemo(
    () => ({
      q: debouncedQ || undefined,
      sort: 'createdAt',
      dir: 'desc',
      ...(mimePrefix !== undefined && mimePrefix !== ''
        ? { mime: mimePrefix }
        : {}),
    }),
    [debouncedQ, mimePrefix],
  );
  const list = usePaginatedList<MediaItemRow>({
    path: '/admin/media',
    query: listQuery,
    fixedPerPage: pickerPerPage,
  });

  if (!open) {
    return null;
  }

  const items = list.rows;

  return (
    <div
      className='fixed inset-0 z-50 flex flex-col bg-white'
      role='dialog'
      aria-modal='true'
      aria-labelledby='media-picker-title'
      data-testid='media-picker-modal'
    >
      <MediaPickerModalHeader
        closeRef={closeRef}
        searchInput={searchInput}
        total={list.total}
        onSearchChange={setSearchInput}
        onClose={onClose}
      />

      <div className='min-h-0 flex-1 overflow-y-auto px-4 py-4'>
        {list.loading ? (
          <p className='text-sm text-slate-500'>{t('ui.common.loading')}</p>
        ) : items.length === 0 ? (
          <AdminEmpty message={t('ui.mediaPicker.empty')} />
        ) : (
          <MediaPickerGrid items={items} onSelect={onSelect} />
        )}
      </div>

      <footer className='shrink-0 border-t border-slate-200 px-4 py-3'>
        <AdminPagination
          links={list.links}
          busy={list.loading}
          onNavigate={list.followLink}
          t={t}
        />
      </footer>
    </div>
  );
}
